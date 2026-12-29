#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod language;
mod model;

use base64::{engine::general_purpose::STANDARD, Engine};
use std::{fs::OpenOptions, io::Write};
use tauri::{Manager, WebviewWindow, WindowEvent};

#[tauri::command]
fn window_action(window: WebviewWindow, action: &str) -> Result<String, String> {
    let err = |e: tauri::Error| e.to_string();
    match action {
        "min" => window.minimize().map_err(err)?,
        "max" => {
            if window.is_maximized().map_err(err)? {
                window.unmaximize().map_err(err)?
            } else {
                window.maximize().map_err(err)?
            }
        }
        "drag" => window.start_dragging().map_err(err)?,
        "close" => {
            window.destroy().map_err(err)?;
            return Ok("closed".into());
        }
        "state" => {}
        _ => return Err("未知窗口操作".into()),
    }
    Ok(window.is_maximized().map_err(err)?.to_string())
}

#[tauri::command]
fn desktop_info(window: WebviewWindow, report: Option<String>) -> String {
    #[cfg(feature = "smoke")]
    if let Some(line) = report {
        let result = if line == "minimized" {
            let ok = window.is_minimized().unwrap_or(false);
            let _ = window.unminimize();
            if ok {
                "PASS minimize".to_owned()
            } else {
                "FAIL minimize".to_owned()
            }
        } else {
            line
        };
        if let Ok(mut f) = OpenOptions::new()
            .create(true)
            .append(true)
            .open(std::env::temp_dir().join("ait-studio-native-qa.log"))
        {
            let _ = writeln!(f, "{result}");
        }
    }
    #[cfg(not(feature = "smoke"))]
    let _ = (window, report);

    use ait_sdk_host::webview2::{preflight, Status};
    match preflight(None) {
        Status::Registered { .. } => "Windows · WebView2".into(),
        _ => "Windows · 已启动".into(),
    }
}

// The renderer can request this one public project page. It supplies no URL or arguments.
#[tauri::command]
fn open_collection() -> Result<(), String> {
    #[cfg(windows)]
    {
        #[link(name = "shell32")]
        extern "system" {
            fn ShellExecuteW(
                hwnd: isize,
                operation: *const u16,
                file: *const u16,
                parameters: *const u16,
                directory: *const u16,
                show: i32,
            ) -> isize;
        }
        let page: Vec<u16> = "https://github.com/OpenAstronautics/AITSoftwareCollection\0"
            .encode_utf16()
            .collect();
        let null = std::ptr::null();
        // SAFETY: page is NUL-terminated and lives throughout this synchronous call.
        if unsafe { ShellExecuteW(0, null, page.as_ptr(), null, null, 1) } > 32 {
            return Ok(());
        }
    }
    Err("无法启动默认浏览器".into())
}

const SAFE_FORMATS: [&str; 6] = ["xlsx", "csv", "tsv", "txt", "aitseqproj", "zip"];

fn save_format(name: &str) -> Result<&str, String> {
    let ext = name
        .rsplit_once('.')
        .map(|(_, ext)| ext)
        .unwrap_or_default();
    if name.len() > 640
        || name.contains(['/', '\\', ':', '\0'])
        || !SAFE_FORMATS.iter().any(|x| ext.eq_ignore_ascii_case(x))
    {
        return Err("文件名或格式无效".into());
    }
    Ok(ext)
}

#[tauri::command]
async fn save_copy(window: WebviewWindow, name: String, payload: String) -> Result<String, String> {
    let ext = save_format(&name)?;
    if payload.len() > 96 * 1024 * 1024 {
        return Err("超出导出限制".into());
    }
    let bytes = STANDARD.decode(payload).map_err(|_| "导出数据无效")?;
    let choice = rfd::AsyncFileDialog::new()
        .set_parent(&window)
        .set_file_name(&name)
        .set_title("保存新副本 · 请选择新文件名")
        .add_filter(ext.to_uppercase(), &[ext])
        .save_file()
        .await;
    let Some(file) = choice else {
        return Ok(String::new());
    };
    let target = file.path();
    if !target
        .extension()
        .and_then(|v| v.to_str())
        .is_some_and(|s| s.eq_ignore_ascii_case(ext))
    {
        return Err("请保留文件扩展名".into());
    }
    // Restrict writes to a new file chosen by the native picker. No renderer path grants.
    let mut writer = OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(target)
        .map_err(|e| {
            if e.kind() == std::io::ErrorKind::AlreadyExists {
                "文件已存在，请另选名称以保护原件".to_owned()
            } else {
                e.to_string()
            }
        })?;
    if let Err(e) = writer.write_all(&bytes).and_then(|_| writer.sync_all()) {
        drop(writer);
        let _ = std::fs::remove_file(target);
        return Err(e.to_string());
    }
    Ok(target
        .file_name()
        .unwrap_or_default()
        .to_string_lossy()
        .into_owned())
}

fn main() {
    let builder = tauri::Builder::default();
    #[cfg(feature = "smoke")]
    let builder = builder.on_page_load(|web, load| {
        if matches!(load.event(), tauri::webview::PageLoadEvent::Finished) {
            let _ = web.eval(include_str!("../../tests/native-smoke.js"));
        }
    });
    builder
        .manage(language::Session::default())
        .invoke_handler(tauri::generate_handler![
            window_action,
            save_copy,
            desktop_info,
            open_collection,
            language::lsp_choose,
            language::lsp_call,
            language::lsp_disconnect,
            model::complete_local
        ])
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                if let Some(web) = window.get_webview_window("main") {
                    if web
                        .eval("window.dispatchEvent(new Event('studio-close'))")
                        .is_ok()
                    {
                        api.prevent_close();
                    }
                }
            }
            if let WindowEvent::Destroyed = event {
                window.state::<language::Session>().stop();
            }
        })
        .run(tauri::generate_context!())
        .expect("AIT Sequence Studio");
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn target_validation() {
        assert_eq!(save_format("中文名.xlsx").unwrap(), "xlsx");
        for s in ["../a.csv", "C:\\a.csv", "a.cmd", "a.zip:foo.txt"] {
            assert!(save_format(s).is_err())
        }
    }
}
