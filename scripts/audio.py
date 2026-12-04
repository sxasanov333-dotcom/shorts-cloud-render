import math
import os
import wave
import numpy as np

SR = 44100
DURATION = 15.0
N = int(SR * DURATION)
BPM = 120.0
BEAT = 60.0 / BPM  # 0.5s


def env_exp(length, decay):
    t = np.arange(length) / SR
    return np.exp(-t * decay)


def add_mono(buf, start_s, sig, gain=1.0):
    i0 = int(start_s * SR)
    if i0 >= len(buf) or i0 + len(sig) <= 0:
        return
    s0 = max(0, -i0)
    b0 = max(0, i0)
    cnt = min(len(sig) - s0, len(buf) - b0)
    buf[b0 : b0 + cnt] += sig[s0 : s0 + cnt] * gain


def make_kick(dur=0.22):
    n = int(SR * dur)
    t = np.arange(n) / SR
    freq = 48.0 + 115.0 * np.exp(-t * 36.0)
    phase = 2 * math.pi * np.cumsum(freq) / SR
    sig = np.sin(phase) * np.exp(-t * 14.0)
    return np.tanh(sig * 1.6) * 0.9


def make_snare(dur=0.16):
    n = int(SR * dur)
    t = np.arange(n) / SR
    rng = np.random.default_rng(42)
    noise = rng.normal(0, 1, n) * np.exp(-t * 24.0)
    body = np.sin(2 * math.pi * 185.0 * t) * np.exp(-t * 26.0)
    return (noise * 0.55 + body * 0.45) * 0.65


def make_hat(dur=0.05):
    n = int(SR * dur)
    t = np.arange(n) / SR
    rng = np.random.default_rng(7)
    noise = rng.normal(0, 1, n)
    hp = np.diff(noise, prepend=0.0)
    return hp * np.exp(-t * 75.0) * 0.22


def make_bass_note(freq, dur=0.45):
    n = int(SR * dur)
    t = np.arange(n) / SR
    sig = 0.7 * np.sin(2 * math.pi * freq * t) + 0.3 * np.sin(2 * math.pi * freq * 2 * t)
    env = np.minimum(1.0, t / 0.01) * np.exp(-t * 4.5)
    return np.tanh(sig * 1.4) * env * 0.45


def make_riser(start_s, dur_s):
    n = int(SR * dur_s)
    t = np.arange(n) / SR
    p = t / dur_s
    freq = 120.0 * (2.0 ** (p * 3.0))
    phase = 2 * math.pi * np.cumsum(freq) / SR
    rng = np.random.default_rng(99)
    noise = rng.normal(0, 1, n) * (p ** 2) * 0.25
    tone = np.sin(phase) * (p ** 1.6) * 0.28
    return tone + noise


def make_drop_boom(dur=1.2):
    n = int(SR * dur)
    t = np.arange(n) / SR
    freq = 38.0 + 130.0 * np.exp(-t * 20.0)
    phase = 2 * math.pi * np.cumsum(freq) / SR
    sub = np.sin(phase) * np.exp(-t * 3.0)
    rng = np.random.default_rng(11)
    punch = rng.normal(0, 1, n) * np.exp(-t * 18.0) * 0.35
    return np.tanh((sub + punch) * 1.5) * 0.95


def make_tick(freq=950.0, dur=0.07):
    n = int(SR * dur)
    t = np.arange(n) / SR
    return np.sin(2 * math.pi * freq * t) * np.exp(-t * 55.0) * 0.35


def make_whoosh(dur=0.35):
    n = int(SR * dur)
    t = np.arange(n) / SR
    rng = np.random.default_rng(123)
    noise = rng.normal(0, 1, n)
    env = np.sin(math.pi * t / dur) ** 1.5
    k = 12
    smooth = np.convolve(noise, np.ones(k) / k, mode='same')
    return smooth * env * 0.55


def make_chime(freqs=(523.25, 659.25, 783.99, 1046.5), dur=1.6):
    n = int(SR * dur)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for idx, f in enumerate(freqs):
        delay = idx * 0.06
        m = np.maximum(0.0, t - delay)
        active = (t >= delay).astype(float)
        out += active * np.sin(2 * math.pi * f * m) * np.exp(-m * 2.5) * 0.18
    return out


def main():
    mix = np.zeros(N, dtype=np.float64)
    kick = make_kick()
    snare = make_snare()
    hat = make_hat()

    bass_prog = [55.0, 55.0, 65.41, 49.0]

    for b in range(30):
        t = b * BEAT
        if t < 5.5:
            add_mono(mix, t, kick, 0.78)
            if b % 2 == 1:
                add_mono(mix, t, snare, 0.55)
            add_mono(mix, t + 0.25, hat, 0.55)
            add_mono(mix, t, make_bass_note(bass_prog[(b // 2) % 4], 0.45), 0.75)
        elif t < 9.0:
            if b % 2 == 0:
                add_mono(mix, t, kick, 0.65)
                add_mono(mix, t, make_bass_note(43.65, 0.7), 0.55)
        elif t >= 9.5:
            add_mono(mix, t, kick, 0.92)
            if b % 2 == 1:
                add_mono(mix, t, snare, 0.78)
            add_mono(mix, t + 0.125, hat, 0.45)
            add_mono(mix, t + 0.25, hat, 0.7)
            add_mono(mix, t + 0.375, hat, 0.45)
            add_mono(mix, t, make_bass_note(bass_prog[(b // 2) % 4], 0.46), 0.95)

    add_mono(mix, 7.2, make_riser(7.2, 2.25), 0.85)
    add_mono(mix, 9.5, make_drop_boom(), 0.95)
    add_mono(mix, 9.5, make_whoosh(0.4), 0.75)

    add_mono(mix, 0.05, make_whoosh(0.35), 0.8)
    add_mono(mix, 2.5, make_tick(660.0), 0.7)
    add_mono(mix, 5.5, make_tick(420.0, 0.14), 0.85)
    for qt in [6.3, 6.8, 7.3, 7.8, 8.2]:
        add_mono(mix, qt, make_tick(300.0, 0.08), 0.55)
    add_mono(mix, 12.0, make_chime(), 0.9)
    add_mono(mix, 13.4, make_tick(880.0, 0.09), 0.6)

    peak = np.max(np.abs(mix))
    if peak > 0:
        mix = mix / max(peak, 1.0) * 0.88
    mix = np.tanh(mix * 1.15)
    pcm = (np.clip(mix, -1.0, 1.0) * 32767.0).astype(np.int16)

    os.makedirs('output', exist_ok=True)
    out_wav = os.path.join('output', 'audio.wav')
    with wave.open(out_wav, 'wb') as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())
    print(f'Generated {out_wav} ({DURATION}s, {SR}Hz)')


if __name__ == '__main__':
    main()
