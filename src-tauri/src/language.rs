use serde_json::{json, Value};
use std::{
    io::{BufRead, BufReader, Read, Write},
    path::Path,
    process::{Child, Command, Stdio},
    sync::{
        mpsc::{self, Receiver},
        Mutex,
    },
    time::{Duration, Instant},
};

#[derive(Default)]
pub struct Session(Mutex<Option<Server>>);
impl Session {
    pub fn stop(&self) {
        if let Ok(mut x) = self.0.lock() {
            x.take();
        }
    }
}
struct Server {
    child: Child,
    messages: Receiver<Value>,
    serial: u64,
    version: i64,
    text: String,
    uri: String,
    incremental: bool,
}
impl Drop for Server {
    fn drop(&mut self) {
        if self.child.try_wait().ok().flatten().is_none() {
            let _ = self.emit(
                &json!({"jsonrpc":"2.0","id":self.serial+1,"method":"shutdown","params":null}),
            );
            let _ = self.messages.recv_timeout(Duration::from_millis(130));
            let _ = self.emit(&json!({"jsonrpc":"2.0","method":"exit"}));
            for _ in 0..8 {
                if self.child.try_wait().ok().flatten().is_some() {
                    return;
                }
                std::thread::sleep(Duration::from_millis(15));
            }
            let _ = self.child.kill();
            let _ = self.child.wait();
        }
    }
}

fn frame(reader: &mut impl BufRead) -> Option<Value> {
    let mut size = None;
    let mut remaining = 8192;
    loop {
        let mut header = String::new();
        let n = reader.take(remaining).read_line(&mut header).ok()? as u64;
        if n == 0 || n >= remaining {
            return None;
        }
        remaining -= n;
        if header == "\r\n" {
            break;
        }
        if let Some((key, v)) = header.split_once(':') {
            if key.eq_ignore_ascii_case("Content-Length") {
                size = Some(v.trim().parse::<usize>().ok()?)
            }
        }
    }
    let n = size?;
    if n > 4_194_304 {
        return None;
    }
    let mut bytes = vec![0u8; n];
    reader.read_exact(&mut bytes).ok()?;
    serde_json::from_slice(&bytes).ok()
}
impl Server {
    fn start(exe: &Path, stdio: bool) -> Result<Self, String> {
        if !exe.is_absolute() || !exe.is_file() {
            return Err("请选择本地语言服务器".into());
        }
        let ext = exe
            .extension()
            .and_then(|s| s.to_str())
            .unwrap_or("")
            .to_ascii_lowercase();
        let mut command = match ext.as_str() {
            "exe" => Command::new(exe),
            "cjs" | "js" => {
                let node = Path::new(r"C:\Program Files\nodejs\node.exe");
                if !node.exists() {
                    return Err("需要本机 Node.js，或选择 EXE 语言服务器".into());
                }
                let mut cmd = Command::new(node);
                cmd.arg(exe);
                cmd
            }
            _ => return Err("仅支持 EXE 或 Node.js 语言服务器".into()),
        };
        if stdio {
            command.arg("--stdio");
        }
        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            command.creation_flags(0x08000000);
        }
        let mut child = command
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|e| e.to_string())?;
        let mut reader = BufReader::new(child.stdout.take().ok_or("无法读取语言服务器")?);
        let (tx, rx) = mpsc::sync_channel(64);
        std::thread::spawn(move || {
            while let Some(m) = frame(&mut reader) {
                if tx.send(m).is_err() {
                    break;
                }
            }
        });
        let mut server = Self {
            child,
            messages: rx,
            serial: 0,
            version: 0,
            text: String::new(),
            uri: String::new(),
            incremental: false,
        };
        let init=server.request("initialize",json!({"processId":std::process::id(),"rootUri":null,
            "clientInfo":{"name":"AIT Sequence Studio","version":env!("CARGO_PKG_VERSION")},
            "capabilities":{"general":{"positionEncodings":["utf-16"]},"textDocument":{"completion":{"completionItem":{"snippetSupport":false}}}}}))?;
        let caps = &init["capabilities"];
        if caps["positionEncoding"]
            .as_str()
            .is_some_and(|v| v != "utf-16")
            || !caps["completionProvider"].is_object()
        {
            return Err("该服务未声明 UTF-16 文本补全能力".into());
        }
        let sync = &caps["textDocumentSync"];
        server.incremental = *sync == 2 || sync["change"] == 2;
        server.notify("initialized", json!({}))?;
        Ok(server)
    }
    fn emit(&mut self, m: &Value) -> Result<(), String> {
        let bytes = m.to_string();
        let pipe = self.child.stdin.as_mut().ok_or("语言服务已关闭")?;
        write!(pipe, "Content-Length: {}\r\n\r\n{}", bytes.len(), bytes)
            .and_then(|_| pipe.flush())
            .map_err(|_| "语言服务写入失败".into())
    }
    fn notify(&mut self, method: &str, params: Value) -> Result<(), String> {
        self.emit(&json!({"jsonrpc":"2.0","method":method,"params":params}))
    }
    fn request(&mut self, method: &str, params: Value) -> Result<Value, String> {
        self.serial += 1;
        let id = self.serial;
        self.emit(&json!({"jsonrpc":"2.0","id":id,"method":method,"params":params}))?;
        let expiry =
            Instant::now() + Duration::from_secs(if method == "initialize" { 10 } else { 3 });
        loop {
            let m = self
                .messages
                .recv_timeout(expiry.saturating_duration_since(Instant::now()))
                .map_err(|_| "语言服务超时或已退出")?;
            if m.get("method").is_some() {
                if let Some(request_id) = m.get("id") {
                    self.emit(&json!({"jsonrpc":"2.0","id":request_id,"error":{"code":-32601,"message":"Client operation not supported"}}))?
                }
                continue;
            }
            if m["id"] == id {
                if m.get("error").is_some() {
                    return Err("语言服务器拒绝了当前请求".into());
                }
                return Ok(m["result"].clone());
            }
        }
    }
    fn complete(
        &mut self,
        text: String,
        character: usize,
        language: String,
    ) -> Result<Value, String> {
        if text.len() > 4096
            || text.contains(['\n', '\r'])
            || character > text.encode_utf16().count()
            || language.is_empty()
            || language.len() > 48
            || !language
                .chars()
                .all(|c| c.is_ascii_alphanumeric() || "-_.".contains(c))
        {
            return Err("补全文本或语言标识无效".into());
        }
        let uri = format!("aitseq://session/current.{language}");
        if self.uri != uri {
            if !self.uri.is_empty() {
                self.notify(
                    "textDocument/didClose",
                    json!({"textDocument":{"uri":self.uri}}),
                )?
            }
            self.uri = uri.clone();
            self.version = 1;
            self.notify("textDocument/didOpen",json!({"textDocument":{"uri":uri,"languageId":language,"version":self.version,"text":text}}))?
        } else {
            self.version += 1;
            let edit = if self.incremental {
                json!({"range":{"start":{"line":0,"character":0},"end":{"line":0,"character":self.text.encode_utf16().count()}},"text":text})
            } else {
                json!({"text":text})
            };
            self.notify(
                "textDocument/didChange",
                json!({"textDocument":{"uri":uri,"version":self.version},
                "contentChanges":[edit]}),
            )?
        }
        self.text = text;
        let result=self.request("textDocument/completion",json!({"textDocument":{"uri":uri},"position":{"line":0,"character":character},"context":{"triggerKind":1}}))?;
        let list = result.as_array().or_else(|| result["items"].as_array());
        Ok(Value::Array(
            list.into_iter().flatten().take(48).cloned().collect(),
        ))
    }
}

#[tauri::command]
pub async fn lsp_choose(
    window: tauri::WebviewWindow,
    state: tauri::State<'_, Session>,
    stdio: bool,
) -> Result<String, String> {
    let choice = rfd::AsyncFileDialog::new()
        .set_parent(&window)
        .set_title("选择受信任的语言服务器")
        .add_filter("语言服务器", &["exe", "cjs", "js"])
        .pick_file()
        .await;
    let Some(file) = choice else {
        return Ok(String::new());
    };
    let exe = file.path().to_owned();
    let yes=rfd::AsyncMessageDialog::new().set_parent(&window).set_title("启动本机语言服务器？")
        .set_description(format!("将以当前用户身份运行以下程序。仅启动你信任的语言服务。启用后会发送正在编辑的单元格文本。\n\n{}{}",exe.display(),if stdio{" --stdio"}else{""}))
        .set_buttons(rfd::MessageButtons::YesNo).show().await;
    if !matches!(yes, rfd::MessageDialogResult::Yes) {
        return Ok(String::new());
    }
    let name = exe
        .file_name()
        .unwrap_or_default()
        .to_string_lossy()
        .into_owned();
    let server = tauri::async_runtime::spawn_blocking(move || Server::start(&exe, stdio))
        .await
        .map_err(|e| e.to_string())??;
    state.0.lock().map_err(|_| "服务忙")?.replace(server);
    Ok(name)
}
#[tauri::command]
pub async fn lsp_call(
    app: tauri::AppHandle,
    text: String,
    character: usize,
    language: String,
) -> Result<Value, String> {
    use tauri::Manager;
    tauri::async_runtime::spawn_blocking(move || {
        let session = app.state::<Session>();
        let mut lock = session.0.lock().map_err(|_| "服务忙")?;
        let result = lock
            .as_mut()
            .ok_or("未连接语言服务器")?
            .complete(text, character, language);
        if result.is_err() {
            lock.take();
        }
        result
    })
    .await
    .map_err(|e| e.to_string())?
}
#[tauri::command]
pub fn lsp_disconnect(state: tauri::State<'_, Session>) {
    state.stop()
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn stdio_roundtrip() {
        let path = Path::new(env!("CARGO_MANIFEST_DIR")).join("../tests/fixture-lsp.cjs");
        let mut server = Server::start(&path, true).unwrap();
        for prefix in ["温", "温度"] {
            let data = server
                .complete(
                    prefix.to_owned(),
                    prefix.encode_utf16().count(),
                    "ait-sequence".into(),
                )
                .unwrap();
            assert_eq!(data[0]["label"], "温度复核");
        }
    }
    #[test]
    fn invalid_length_rejected() {
        let mut buf = &b"Content-Length: 8999999\r\n\r\n"[..];
        assert!(frame(&mut buf).is_none())
    }
}
