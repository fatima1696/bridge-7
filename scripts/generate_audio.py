import asyncio
import math
import os
import subprocess
import wave
import numpy as np
import edge_tts

SAMPLE_RATE = 48000
TOTAL_SEC = 105.0
TOTAL_SAMPLES = int(SAMPLE_RATE * TOTAL_SEC)
VOICE = "en-GB-RyanNeural"

BEATS = [
    (0.0, "London's Millennium Bridge started moving on its first day, and the harder people tried to steady themselves, the worse it got."),
    (5.3, "It was June 10, 2000. The bridge was brand new, thin and sleek, and the designers were proud of it. About 90,000 people crossed that day, with up to 2,000 on it at once."),
    (15.15, "At first, it felt solid. Then it swayed sideways, only a little. People felt it under their feet and stepped wider to stay balanced."),
    (26.0, "A few steps landed in the same rhythm by chance, and those steps pushed the bridge the same way. So the sway grew, and the growing sway pulled more people into the same rhythm."),
    (36.15, "Now the whole crowd stepped as one, like skaters on ice, feet wide apart. The bridge moved only about 7 centimeters, yet that was enough to throw everyone off balance. And nobody even noticed they were walking in sync."),
    (47.3, "Two days later, the bridge closed. The steel was plenty strong, so what actually went wrong?"),
    (55.3, "Because the bridge was low, wide, and flexible, its natural sideways sway matched the rhythm of people walking, and engineers had never accounted for how a crowd could lock into that motion and feed it through a feedback loop."),
    (67.2, "When engineers tested it with crowds of up to 275 people, they found about 160 people could be enough to start the wobble."),
    (76.2, "Making the bridge stiffer would have ruined its sleek design, so they added dampers to soak up the sideways energy before it could build."),
    (88.2, "After almost two years closed, 700 engineers walked the bridge to test the fix. In February 2002, it reopened, and it stayed steady."),
    (97.2, "Nobody pushed the bridge on purpose. The crowd was the cause, the feedback loop was what went wrong, and the dampers were the cure."),
]


def synth_tone(freq, dur, vol=0.15, fade_out=True):
    n = int(SAMPLE_RATE * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    sig = np.sin(2 * math.pi * freq * t)
    env = np.exp(-t * 8.0) if fade_out else np.ones_like(t)
    return (sig * env * vol).astype(np.float32)


def synth_noise_burst(dur, vol=0.08, lp_alpha=0.2):
    n = int(SAMPLE_RATE * dur)
    noise = np.random.uniform(-1.0, 1.0, n).astype(np.float32)
    out = np.zeros_like(noise)
    acc = 0.0
    for i in range(n):
        acc = acc + lp_alpha * (noise[i] - acc)
        out[i] = acc
    t = np.linspace(0, 1, n, endpoint=False)
    env = np.sin(math.pi * t) ** 1.5
    return out * env * vol


def add_at(buf, sig, start_sec):
    idx = int(start_sec * SAMPLE_RATE)
    end = min(len(buf), idx + len(sig))
    if end > idx:
        buf[idx:end] += sig[: end - idx]


async def synth_vo(tmp_dir):
    os.makedirs(tmp_dir, exist_ok=True)
    vo_buf = np.zeros(TOTAL_SAMPLES, dtype=np.float32)
    for i, (start_sec, text) in enumerate(BEATS):
        mp3_path = os.path.join(tmp_dir, f"beat_{i:02d}.mp3")
        wav_path = os.path.join(tmp_dir, f"beat_{i:02d}.wav")
        comm = edge_tts.Communicate(text, VOICE, rate="+10%")
        await comm.save(mp3_path)
        subprocess.run(
            ["ffmpeg", "-y", "-i", mp3_path, "-ar", str(SAMPLE_RATE), "-ac", "1", wav_path],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        with wave.open(wav_path, "rb") as wf:
            raw = wf.readframes(wf.getnframes())
            samples = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
        add_at(vo_buf, samples * 0.95, start_sec)
    return vo_buf


def synth_music_and_sfx():
    bed = np.zeros(TOTAL_SAMPLES, dtype=np.float32)
    # Subtle upbeat 120 BPM synth pulse bed
    beat_interval = 0.5
    bass_notes = [110.0, 110.0, 130.81, 146.83]
    for k in range(int(TOTAL_SEC / beat_interval)):
        t_sec = k * beat_interval
        note = bass_notes[(k // 4) % len(bass_notes)]
        add_at(bed, synth_tone(note, 0.28, vol=0.045), t_sec)
        if k % 2 == 1:
            add_at(bed, synth_noise_burst(0.05, vol=0.025, lp_alpha=0.5), t_sec)

    # Foley & UI SFX
    # Footsteps during walking/sync beats (15s-46s and 88s-97s)
    for t_sec in np.arange(15.5, 46.5, 0.5):
        add_at(bed, synth_noise_burst(0.06, vol=0.09, lp_alpha=0.15), t_sec)
    for t_sec in np.arange(88.5, 96.5, 0.5):
        add_at(bed, synth_noise_burst(0.05, vol=0.06, lp_alpha=0.15), t_sec)

    # Camera whooshes on transitions
    for t_sec in [5.0, 15.0, 26.0, 36.0, 47.0, 55.0, 67.0, 76.0, 88.0, 97.0]:
        add_at(bed, synth_noise_burst(0.35, vol=0.08, lp_alpha=0.12), t_sec)

    # Gate clank at 47.3s (CLOSED)
    add_at(bed, synth_tone(95.0, 0.25, vol=0.22), 47.3)
    add_at(bed, synth_tone(72.0, 0.35, vol=0.18), 47.35)

    # Counter ticks (68s-73.5s) and wobble alert at 71.5s (160+)
    for t_sec in np.arange(68.0, 73.5, 0.25):
        add_at(bed, synth_tone(920.0, 0.04, vol=0.06), t_sec)
    add_at(bed, synth_tone(240.0, 0.4, vol=0.16), 71.5)

    # Hydraulic damper hiss + positive green chimes (76.5s, 89s, 102s)
    add_at(bed, synth_noise_burst(0.6, vol=0.09, lp_alpha=0.25), 78.0)
    for t_sec in [82.0, 92.0, 102.5]:
        add_at(bed, synth_tone(523.25, 0.25, vol=0.12), t_sec)
        add_at(bed, synth_tone(659.25, 0.3, vol=0.12), t_sec + 0.08)
        add_at(bed, synth_tone(783.99, 0.35, vol=0.12), t_sec + 0.16)

    return bed


def main():
    os.makedirs("public/audio", exist_ok=True)
    vo = asyncio.run(synth_vo("/tmp/bridge_vo"))
    bed = synth_music_and_sfx()
    mix = np.clip(vo + bed, -0.98, 0.98)
    pcm = (mix * 32767.0).astype(np.int16)

    out_wav = "public/audio/mix.wav"
    with wave.open(out_wav, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(pcm.tobytes())
    print(f"Generated {out_wav} ({os.path.getsize(out_wav)} bytes)")


if __name__ == "__main__":
    main()
