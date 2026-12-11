"""
Renders promo-learnplay-en.mp4 (LTR) and promo-learnplay-ar.mp4 (RTL) at 1920x1080, 60fps
by seeking promo-video/player.html deterministically via Playwright + Chrome and piping frames
into FFmpeg with the mixed voiceover + SFX + ducked music audio track.
"""
import functools
import http.server
import os
import socketserver
import subprocess
import threading
import time
from playwright.sync_api import sync_playwright

CHROME_PATH = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
PROMO_DIR = r"C:\Users\HUAWEI\LearnPlay\promo-video"
ROOT_DIR = r"C:\Users\HUAWEI\LearnPlay"
FPS = 60
DURATION_SEC = 30.0
TOTAL_FRAMES = int(FPS * DURATION_SEC)


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: object) -> None:
        pass


def start_static_server(directory: str) -> tuple[socketserver.TCPServer, int]:
    handler = functools.partial(QuietHandler, directory=directory)
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, port


def render_variant(lang: str, audio_file: str, output_mp4: str, port: int) -> None:
    url = f"http://127.0.0.1:{port}/player.html?lang={lang}"
    print(f"[{lang.upper()}] Rendering {TOTAL_FRAMES} frames at {FPS}fps from {url} -> {output_mp4}")

    ffmpeg_cmd = [
        "ffmpeg",
        "-y",
        "-f", "image2pipe",
        "-vcodec", "png",
        "-r", str(FPS),
        "-i", "-",
        "-i", audio_file,
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "16",
        "-pix_fmt", "yuv420p",
        "-c:a", "copy",
        "-shortest",
        output_mp4,
    ]

    proc = subprocess.Popen(ffmpeg_cmd, stdin=subprocess.PIPE)
    assert proc.stdin is not None

    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=CHROME_PATH,
            headless=True,
            args=["--no-sandbox", "--disable-gpu-sandbox"],
        )
        page = browser.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
        page.goto(url, wait_until="networkidle", timeout=60000)
        page.evaluate("() => document.fonts.ready")
        page.wait_for_function("() => typeof window.seekToTime === 'function'")

        t_start = time.time()
        for frame in range(TOTAL_FRAMES):
            sec = frame / FPS
            page.evaluate("(t) => window.seekToTime(t)", sec)
            png_bytes = page.screenshot(type="png")
            proc.stdin.write(png_bytes)
            if frame % 300 == 0:
                elapsed = time.time() - t_start
                print(f"[{lang.upper()}] Frame {frame}/{TOTAL_FRAMES} ({elapsed:.1f}s)")

        browser.close()

    proc.stdin.close()
    rc = proc.wait()
    if rc != 0:
        raise RuntimeError(f"FFmpeg failed with exit code {rc} for {lang}")
    print(f"[{lang.upper()}] Completed: {output_mp4}")


if __name__ == "__main__":
    server, port = start_static_server(PROMO_DIR)
    try:
        render_variant(
            "en",
            os.path.join(PROMO_DIR, "audio", "mix-en.m4a"),
            os.path.join(ROOT_DIR, "promo-learnplay-en.mp4"),
            port,
        )
        render_variant(
            "ar",
            os.path.join(PROMO_DIR, "audio", "mix-ar.m4a"),
            os.path.join(ROOT_DIR, "promo-learnplay-ar.mp4"),
            port,
        )
    finally:
        server.shutdown()
