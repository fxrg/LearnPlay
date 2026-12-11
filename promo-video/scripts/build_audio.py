"""
Synthesizes crisp SFX and a clean, upbeat modern background music track (30.0s, 48kHz stereo)
and mixes them with edge-tts voiceovers (ducking music under voiceover).
"""
import math
import os
import struct
import subprocess
import wave

SAMPLE_RATE = 48000
DURATION_SEC = 30.0
TOTAL_SAMPLES = int(SAMPLE_RATE * DURATION_SEC)


def clamp(v: float) -> float:
    return max(-1.0, min(1.0, v))


def write_wav(path: str, left: list[float], right: list[float]) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        frames = bytearray()
        for l_val, r_val in zip(left, right):
            li = int(clamp(l_val) * 32767.0)
            ri = int(clamp(r_val) * 32767.0)
            frames.extend(struct.pack("<hh", li, ri))
        wf.writeframes(bytes(frames))


def add_tone(
    buf_l: list[float],
    buf_r: list[float],
    start_s: float,
    dur_s: float,
    freq_start: float,
    freq_end: float,
    amp: float,
    wave_type: str = "sine",
    pan: float = 0.0,
) -> None:
    start_i = max(0, int(start_s * SAMPLE_RATE))
    count = int(dur_s * SAMPLE_RATE)
    gain_l = math.sqrt(0.5 * (1.0 - pan))
    gain_r = math.sqrt(0.5 * (1.0 + pan))
    phase = 0.0

    for i in range(count):
        idx = start_i + i
        if idx >= len(buf_l):
            break
        t = i / max(1, count - 1)
        freq = freq_start + (freq_end - freq_start) * t
        phase += 2.0 * math.pi * freq / SAMPLE_RATE

        # Smooth attack/decay envelope
        attack = min(1.0, i / max(1, int(0.012 * SAMPLE_RATE)))
        decay = (1.0 - t) ** 1.6
        env = attack * decay

        if wave_type == "triangle":
            val = 2.0 / math.pi * math.asin(math.sin(phase))
        elif wave_type == "square":
            val = 0.55 if math.sin(phase) >= 0 else -0.55
        else:
            val = math.sin(phase)

        sample = val * env * amp
        buf_l[idx] += sample * gain_l
        buf_r[idx] += sample * gain_r


def build_sfx_track(out_wav: str) -> None:
    l = [0.0] * TOTAL_SAMPLES
    r = [0.0] * TOTAL_SAMPLES

    # 1. Bass whooshes on headline slams (0.2s, 2.2s)
    add_tone(l, r, 0.18, 0.38, 160.0, 52.0, 0.42, "sine")
    add_tone(l, r, 2.18, 0.40, 180.0, 55.0, 0.45, "sine")

    # 2. Laser scan + module chimes (5.0s - 8.5s)
    add_tone(l, r, 4.95, 0.90, 280.0, 820.0, 0.14, "triangle")
    for idx, t_s in enumerate([6.45, 6.75, 7.05, 7.50, 7.65, 7.80]):
        freq = [523.25, 659.25, 783.99, 880.0, 987.77, 1046.5][idx]
        add_tone(l, r, t_s, 0.22, freq, freq, 0.20, "triangle", pan=(idx % 2 - 0.5) * 0.3)

    # 3. UI Click (13.0s)
    add_tone(l, r, 13.30, 0.08, 920.0, 420.0, 0.30, "triangle")

    # 4. Bright success ding (17.5s - 18.0s)
    add_tone(l, r, 17.55, 0.18, 659.25, 659.25, 0.28, "triangle")
    add_tone(l, r, 17.66, 0.32, 987.77, 987.77, 0.32, "triangle")

    # 5. Error buzz + heart-break thud (19.0s - 19.5s)
    add_tone(l, r, 19.40, 0.22, 190.0, 135.0, 0.32, "square")
    add_tone(l, r, 19.45, 0.34, 110.0, 44.0, 0.48, "sine")

    # 6. Fast clock ticks during Final Exam (22.0s - 23.8s)
    for k in range(8):
        t_tick = 22.0 + k * 0.22
        add_tone(l, r, t_tick, 0.045, 1450.0, 1100.0, 0.18, "triangle")

    # 7. Notification pop (24.2s)
    add_tone(l, r, 24.20, 0.16, 587.33, 880.0, 0.30, "sine")

    write_wav(out_wav, l, r)


def build_music_track(out_wav: str) -> None:
    l = [0.0] * TOTAL_SAMPLES
    r = [0.0] * TOTAL_SAMPLES

    # Upbeat 120 BPM (0.5s per beat) modern synth-pop progression (Am - F - C - G)
    chords = [
        (220.00, 261.63, 329.63),  # Am
        (174.61, 220.00, 261.63),  # F
        (261.63, 329.63, 392.00),  # C
        (196.00, 246.94, 293.66),  # G
    ]
    beat_sec = 0.5
    total_beats = int(DURATION_SEC / beat_sec)

    for b in range(total_beats):
        t0 = b * beat_sec
        chord = chords[(b // 4) % len(chords)]

        # Soft kick on 0 and 2
        if b % 2 == 0:
            add_tone(l, r, t0, 0.18, 120.0, 48.0, 0.38, "sine")

        # Gentle pluck arpeggio every eighth note
        note = chord[b % len(chord)] * 2.0
        add_tone(l, r, t0, 0.28, note, note, 0.16, "triangle", pan=-0.25 if b % 2 == 0 else 0.25)
        add_tone(l, r, t0 + 0.25, 0.22, chord[(b + 1) % len(chord)] * 2.0, chord[(b + 1) % len(chord)] * 2.0, 0.12, "sine", pan=0.2 if b % 2 == 0 else -0.2)

        # Warm pad on bar start
        if b % 4 == 0:
            for c_freq in chord:
                add_tone(l, r, t0, 1.9, c_freq, c_freq, 0.08, "sine")

    write_wav(out_wav, l, r)


def mix_final_audio(vo_mp3: str, sfx_wav: str, music_wav: str, out_aac: str) -> None:
    # Duck music to ~14% when voiceover is active, keep voiceover at 100%, SFX at 85%, full 30s stereo 48kHz
    filter_complex = (
        "[0:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,apad=whole_dur=30[vo];"
        "[1:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=0.85[sfx];"
        "[2:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,volume=0.14[mus];"
        "[mus][vo]sidechaincompress=threshold=0.02:ratio=4:attack=20:release=250[ducked];"
        "[vo][sfx][ducked]amix=inputs=3:duration=longest:normalize=0,alimiter=limit=0.95[out]"
    )
    cmd = [
        "ffmpeg",
        "-y",
        "-i", vo_mp3,
        "-i", sfx_wav,
        "-i", music_wav,
        "-filter_complex", filter_complex,
        "-map", "[out]",
        "-t", "30",
        "-ar", "48000",
        "-ac", "2",
        "-c:a", "aac",
        "-b:a", "192k",
        out_aac,
    ]
    subprocess.run(cmd, check=True)


if __name__ == "__main__":
    base = r"C:\Users\HUAWEI\LearnPlay\promo-video\audio"
    sfx_path = os.path.join(base, "sfx.wav")
    mus_path = os.path.join(base, "music.wav")
    build_sfx_track(sfx_path)
    build_music_track(mus_path)
    mix_final_audio(os.path.join(base, "voiceover-ar.mp3"), sfx_path, mus_path, os.path.join(base, "mix-ar.m4a"))
    mix_final_audio(os.path.join(base, "voiceover-en.mp3"), sfx_path, mus_path, os.path.join(base, "mix-en.m4a"))
    print("Audio mixes generated successfully.")
