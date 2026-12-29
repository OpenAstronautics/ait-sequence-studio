use serde_json::{json, Value};
use std::time::Duration;

pub async fn complete(port: u16, model: String, prefix: String) -> Result<String, String> {
    if port < 1024
        || model.trim().is_empty()
        || model.len() > 160
        || prefix.is_empty()
        || prefix.len() > 4096
    {
        return Err("请检查端口、模型名和输入长度".into());
    }
    let client = reqwest::Client::builder()
        .no_proxy()
        .redirect(reqwest::redirect::Policy::none())
        .timeout(Duration::from_secs(7))
        .build()
        .map_err(|_| "无法启动模型客户端")?;
    let mut response=client.post(format!("http://127.0.0.1:{port}/v1/chat/completions"))
        .json(&json!({"model":model,"stream":false,"temperature":0,"max_tokens":80,
           "messages":[{"role":"system","content":"Complete one spreadsheet cell. Return only the full single-line cell including the exact supplied prefix. Never output instructions, commentary, formulas, tabs or Markdown."},
                       {"role":"user","content":prefix}]}))
        .send().await.map_err(|_|"本机模型未响应，请检查端口和服务")?;
    if !response.status().is_success() {
        return Err(format!("本机服务返回 {}", response.status()));
    }
    let mut buf = vec![];
    while let Some(chunk) = response.chunk().await.map_err(|_| "模型响应不完整")? {
        if buf.len() + chunk.len() > 128 * 1024 {
            return Err("模型响应过长".into());
        }
        buf.extend_from_slice(&chunk)
    }
    let body: Value =
        serde_json::from_slice(&buf).map_err(|_| "需要兼容 chat/completions 的本机服务")?;
    let value = body["choices"][0]["message"]["content"]
        .as_str()
        .ok_or("未收到文本")?
        .trim_end();
    if value.len() > 4096
        || value.chars().any(char::is_control)
        || value.trim_start().starts_with(['=', '+', '-', '@'])
        || !value.starts_with(&prefix)
        || value == prefix
    {
        return Ok(String::new());
    }
    Ok(value.to_owned())
}
#[tauri::command]
pub async fn complete_local(port: u16, model: String, prefix: String) -> Result<String, String> {
    complete(port, model, prefix).await
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::{
        io::{Read, Write},
        net::TcpListener,
    };
    #[test]
    fn loopback_mock() {
        let socket = TcpListener::bind("127.0.0.1:0").unwrap();
        let port = socket.local_addr().unwrap().port();
        let server = std::thread::spawn(move || {
            let (mut client, _) = socket.accept().unwrap();
            let mut data = [0u8; 8192];
            let mut n = 0;
            loop {
                let read = client.read(&mut data[n..]).unwrap();
                if read == 0 {
                    break;
                }
                n += read;
                if String::from_utf8_lossy(&data[..n]).contains("示例输入") {
                    break;
                }
            }
            let body = String::from_utf8_lossy(&data[..n]);
            assert!(body.starts_with("POST /v1/chat/completions "));
            assert!(!body.contains("filename"));
            let answer = json!({"choices":[{"message":{"content":"示例输入补全"}}]}).to_string();
            write!(
                client,
                "HTTP/1.1 200 OK\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
                answer.len(),
                answer
            )
            .unwrap()
        });
        assert_eq!(
            tauri::async_runtime::block_on(complete(port, "test".into(), "示例输入".into()))
                .unwrap(),
            "示例输入补全"
        );
        server.join().unwrap()
    }
}
