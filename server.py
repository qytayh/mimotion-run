# -*- coding: utf8 -*-
import argparse
import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from main import MiMotion


ROOT = Path(__file__).resolve().parent
WEB_ROOT = ROOT / "web"
MAX_STEP = 98800
ALLOWED_HOSTS = {
    host.strip().lower()
    for host in os.environ.get("ALLOWED_HOSTS", "").split(",")
    if host.strip()
}


def _hostname_from_header(host_header):
    host = host_header.split(",", 1)[0].strip().lower()
    if host.startswith("[") and "]" in host:
        return host[1:host.index("]")]
    if ":" in host:
        return host.rsplit(":", 1)[0]
    return host


def _is_allowed_host(host_header):
    if not ALLOWED_HOSTS:
        return True
    if not host_header:
        return False
    host = host_header.split(",", 1)[0].strip().lower()
    hostname = _hostname_from_header(host)
    return host in ALLOWED_HOSTS or hostname in ALLOWED_HOSTS


def _read_json(handler):
    content_length = int(handler.headers.get("Content-Length", "0"))
    if content_length <= 0:
        raise ValueError("请求体不能为空")
    if content_length > 20 * 1024:
        raise ValueError("请求体过大")

    body = handler.rfile.read(content_length)
    try:
        return json.loads(body.decode("utf-8"))
    except json.JSONDecodeError:
        raise ValueError("JSON 格式错误")


def _validate_submit_payload(payload):
    user = str(payload.get("user", "")).strip()
    password = str(payload.get("password", ""))

    if not user:
        raise ValueError("请输入账号")
    if not password:
        raise ValueError("请输入密码")

    try:
        step = int(payload.get("step", 0))
    except (TypeError, ValueError):
        raise ValueError("步数必须是数字")

    if step < 1 or step > MAX_STEP:
        raise ValueError(f"步数范围为 1-{MAX_STEP}")

    return user, password, step


def submit_steps(payload):
    user, password, step = _validate_submit_payload(payload)
    message = MiMotion({
        "user": user,
        "password": password,
        "step": step,
    }).main()

    return {
        "ok": "修改信息: success" in message,
        "step": step,
        "message": message.strip(),
    }


class MiMotionHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(WEB_ROOT), **kwargs)

    def log_message(self, fmt, *args):
        # Keep access logs compact and avoid printing request bodies.
        print("%s - %s" % (self.address_string(), fmt % args))

    def send_json(self, status, payload):
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path == "/api/health":
            self.send_json(200, {"ok": True})
            return
        if not _is_allowed_host(self.headers.get("Host", "")):
            self.send_error(403, "Host not allowed")
            return
        super().do_GET()

    def do_POST(self):
        if not _is_allowed_host(self.headers.get("Host", "")):
            self.send_json(403, {"ok": False, "message": "当前访问域名未允许"})
            return
        if self.path != "/api/submit":
            self.send_json(404, {"ok": False, "message": "接口不存在"})
            return

        try:
            result = submit_steps(_read_json(self))
            self.send_json(200, result)
        except ValueError as exc:
            self.send_json(400, {"ok": False, "message": str(exc)})
        except Exception as exc:
            self.send_json(500, {"ok": False, "message": f"提交失败: {exc}"})


def main():
    parser = argparse.ArgumentParser(description="MiMotion local web server")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", default=8000, type=int)
    args = parser.parse_args()

    if not WEB_ROOT.exists():
        raise RuntimeError(f"web directory not found: {WEB_ROOT}")

    httpd = ThreadingHTTPServer((args.host, args.port), MiMotionHandler)
    print(f"MiMotion web server: http://{args.host}:{args.port}")
    print("Press Ctrl+C to stop.")
    httpd.serve_forever()


if __name__ == "__main__":
    main()
