// Generated from the backend info payload; runtime refreshes hardware/languages via `skanllm info --json`.
import type { InfoPayload } from "./types";

export const DEFAULT_INFO: InfoPayload = {
  "version": "0.5.4",
  "engines": [
    {
      "key": "surya",
      "label": "Surya 2.5 Q8_0",
      "settings_label": "Surya 2.5 Q8_0",
      "catalog_label": "Surya 2.5 Q8_0",
      "default_model": "hf://datalab-to/surya-ocr-2.5-gguf:Q8_0",
      "reference": "hf://datalab-to/surya-ocr-2.5-gguf:Q8_0",
      "aliases": [
        "surya",
        "surya-2.5",
        "hf://datalab-to/surya-ocr-2.5-gguf:Q8_0"
      ],
      "mode": "",
      "needs_server": true,
      "cloud": false,
      "supports_grounding": true,
      "supports_mtp": false,
      "uses_parallel": true,
      "uses_dpi": true,
      "repairs_empty": true,
      "catalog": true,
      "manageable": true,
      "license_required": false,
      "license_title": "",
      "license_text": ""
    },
    {
      "key": "lighton",
      "label": "LightOnOCR 3 Q4_K_M",
      "settings_label": "LightOnOCR 3 Q4_K_M",
      "catalog_label": "LightOnOCR 3 Q4_K_M",
      "default_model": "hf://prithivMLmods/LightOnOCR-3-0.8B-MTP-Repacked:Q4_K_M",
      "reference": "hf://prithivMLmods/LightOnOCR-3-0.8B-MTP-Repacked:Q4_K_M",
      "aliases": [
        "lighton",
        "lighton-3",
        "hf://prithivMLmods/LightOnOCR-3-0.8B-MTP-Repacked:Q4_K_M"
      ],
      "mode": "",
      "needs_server": true,
      "cloud": false,
      "supports_grounding": true,
      "supports_mtp": true,
      "uses_parallel": true,
      "uses_dpi": false,
      "repairs_empty": false,
      "catalog": true,
      "manageable": true,
      "license_required": false,
      "license_title": "",
      "license_text": ""
    },
    {
      "key": "chandra",
      "label": "Chandra OCR 2 IQ4_NL",
      "settings_label": "Chandra OCR 2 IQ4_NL (Ramalama)",
      "catalog_label": "Chandra OCR 2 IQ4_NL",
      "default_model": "hf://prithivMLmods/chandra-ocr-2-IQ-GGUF:IQ4_NL",
      "reference": "hf://prithivMLmods/chandra-ocr-2-IQ-GGUF:IQ4_NL",
      "aliases": [
        "chandra",
        "chandra-2",
        "chandra-ocr-2",
        "hf://prithivMLmods/chandra-ocr-2-IQ-GGUF:IQ4_NL"
      ],
      "mode": "",
      "needs_server": true,
      "cloud": false,
      "supports_grounding": true,
      "supports_mtp": true,
      "uses_parallel": true,
      "uses_dpi": true,
      "repairs_empty": false,
      "catalog": true,
      "manageable": true,
      "license_required": false,
      "license_title": "",
      "license_text": ""
    },
    {
      "key": "chrome-lens",
      "label": "Chrome Lens",
      "settings_label": "Chrome Lens",
      "catalog_label": "Chrome Lens",
      "default_model": "chrome-lens",
      "reference": "chrome-lens",
      "aliases": [
        "chrome-lens"
      ],
      "mode": "cloud",
      "needs_server": false,
      "cloud": true,
      "supports_grounding": false,
      "supports_mtp": false,
      "uses_parallel": false,
      "uses_dpi": false,
      "repairs_empty": false,
      "catalog": false,
      "manageable": false,
      "license_required": false,
      "license_title": "",
      "license_text": ""
    },
    {
      "key": "ocria",
      "label": "OCRia-nano 1.5",
      "settings_label": "OCRia-nano 1.5 (LiteParse, CPU)",
      "catalog_label": "OCRia-nano 1.5 (LiteParse)",
      "default_model": "ocria-nano",
      "reference": "ocria:nano",
      "aliases": [
        "ocria",
        "ocria-nano",
        "ocria:nano"
      ],
      "mode": "",
      "needs_server": false,
      "cloud": false,
      "supports_grounding": false,
      "supports_mtp": false,
      "uses_parallel": false,
      "uses_dpi": false,
      "repairs_empty": false,
      "catalog": true,
      "manageable": true,
      "license_required": true,
      "license_title": "models.ocria_license_title",
      "license_text": "models.ocria_license"
    },
    {
      "key": "paddle",
      "label": "PaddleOCR PP-DocLayoutV4 + PP-OCRv6",
      "settings_label": "PaddleOCR PP-DocLayoutV4 + PP-OCRv6 (CPU)",
      "catalog_label": "PaddleOCR PP-DocLayoutV4 + PP-OCRv6",
      "default_model": "paddleocr-local",
      "reference": "paddle:local",
      "aliases": [
        "paddle",
        "paddleocr",
        "paddle:local"
      ],
      "mode": "local",
      "needs_server": false,
      "cloud": false,
      "supports_grounding": false,
      "supports_mtp": false,
      "uses_parallel": true,
      "uses_dpi": true,
      "repairs_empty": false,
      "catalog": true,
      "manageable": true,
      "license_required": false,
      "license_title": "",
      "license_text": ""
    },
    {
      "key": "pleias",
      "label": "Pleias-OCR",
      "settings_label": "Pleias-OCR 1b64b76 (ONNX, CPU)",
      "catalog_label": "Pleias-OCR 1b64b76 (ONNX, CPU)",
      "default_model": "PleIAs/Pleias-OCR",
      "reference": "PleIAs/Pleias-OCR",
      "aliases": [
        "pleias",
        "pleias-ocr",
        "PleIAs/Pleias-OCR"
      ],
      "mode": "local",
      "needs_server": false,
      "cloud": false,
      "supports_grounding": false,
      "supports_mtp": false,
      "uses_parallel": true,
      "uses_dpi": true,
      "repairs_empty": false,
      "catalog": true,
      "manageable": true,
      "license_required": false,
      "license_title": "",
      "license_text": ""
    },
    {
      "key": "pleias-extended",
      "label": "Pleias-OCR-Extended",
      "settings_label": "Pleias-OCR-Extended 80d857c (ONNX, CPU)",
      "catalog_label": "Pleias-OCR-Extended 80d857c (ONNX, CPU)",
      "default_model": "PleIAs/Pleias-OCR-Extended",
      "reference": "PleIAs/Pleias-OCR-Extended",
      "aliases": [
        "pleias-extended",
        "pleias-ocr-extended",
        "PleIAs/Pleias-OCR-Extended"
      ],
      "mode": "local",
      "needs_server": false,
      "cloud": false,
      "supports_grounding": false,
      "supports_mtp": false,
      "uses_parallel": true,
      "uses_dpi": true,
      "repairs_empty": false,
      "catalog": true,
      "manageable": true,
      "license_required": false,
      "license_title": "",
      "license_text": ""
    }
  ],
  "editors": [
    {
      "key": "lfm3-1.7b",
      "reference": "hf://LiquidAI/LFM3-1.7B-GGUF:Q4_K_M",
      "label": "LFM3 1.7B Q4_K_M",
      "default": true
    },
    {
      "key": "nanbeige-4.3-3b",
      "reference": "hf://prithivMLmods/Nanbeige4.3-3B-GGUF:Q4_K_M",
      "label": "Nanbeige 4.3 3B Q4_K_M",
      "default": false
    }
  ],
  "default_editor": "lfm3-1.7b",
  "languages": [
    {
      "code": "en",
      "name": "English"
    },
    {
      "code": "pl",
      "name": "Polski"
    }
  ],
  "hardware": {
    "cpu": "",
    "cores": 0,
    "ram_gb": null,
    "gpus": [],
    "vram_gb": null
  },
  "recommendation": {
    "engine": "pleias",
    "editor_model": "lfm3-1.7b",
    "editor_enabled": true,
    "ocr_reason": "setup.reason_ocr_cpu",
    "editor_reason": "setup.reason_editor_default"
  }
};
