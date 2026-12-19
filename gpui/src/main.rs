use std::path::{Path, PathBuf};
use std::process::ExitCode;

use nsh_platform_gpui::{AppOptions, AppSource, Bundle, run_app, set_ui_sets};

struct Logger;

impl log::Log for Logger {
    fn enabled(&self, metadata: &log::Metadata<'_>) -> bool {
        metadata.level() <= log::Level::Info
    }

    fn log(&self, record: &log::Record<'_>) {
        if self.enabled(record.metadata()) {
            eprintln!("{:>5} {} {}", record.level(), record.target(), record.args());
        }
    }

    fn flush(&self) {}
}

static LOGGER: Logger = Logger;

fn data_dir() -> PathBuf {
    let base = std::env::var_os("XDG_DATA_HOME")
        .map(PathBuf::from)
        .or_else(|| std::env::var_os("HOME").map(|home| PathBuf::from(home).join(".local/share")))
        .unwrap_or_else(|| PathBuf::from("."));
    base.join("com.skanllm.nativeshell")
}

fn main() -> ExitCode {
    let _ = log::set_logger(&LOGGER);
    log::set_max_level(log::LevelFilter::Info);

    set_ui_sets(vec![nsh_base::registry()]);

    let home = std::env::var_os("HOME").map(PathBuf::from);
    let data = data_dir();
    if let Err(error) = std::fs::create_dir_all(&data) {
        eprintln!("skanLLM: cannot create data directory {}: {error}", data.display());
        return ExitCode::FAILURE;
    }

    let code = include_str!("../assets/bundle.js").to_string();
    let capabilities = include_str!("../assets/capabilities.json");
    let window = include_str!("../assets/window.json");

    let bundle = match Bundle::source(code)
        .with_app_id(Some("com.skanllm.nativeshell"))
        .with_main_window(Some(window))
        .with_capabilities_json(Some(capabilities))
    {
        Ok(bundle) => bundle,
        Err(error) => {
            eprintln!("skanLLM: invalid capabilities: {error}");
            return ExitCode::FAILURE;
        }
    };

    let mut paths = nsh_core::access::TrustedPaths::default();
    paths.home_dir = home;
    paths.plugin_dir = std::env::current_exe()
        .ok()
        .and_then(|exe| exe.parent().map(Path::to_path_buf));
    let bundle = bundle.with_system_paths(paths);

    let options = AppOptions {
        app_id: "com.skanllm.nativeshell".to_owned(),
        title: "skanLLM".to_owned(),
        size: (1440, 900),
        data_dir: Some(data),
        ..AppOptions::default()
    };

    run_app(AppSource::Bundle(bundle), options)
}
