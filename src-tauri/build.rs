fn main() {
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&[
            "window_action",
            "save_copy",
            "lsp_choose",
            "lsp_call",
            "lsp_disconnect",
            "complete_local",
            "desktop_info",
            "open_collection",
        ]),
    ))
    .expect("desktop configuration");
}
