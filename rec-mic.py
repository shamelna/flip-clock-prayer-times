# rec-mic.py — record a Windows capture device to WAV until a stop-flag file
# appears. Used by server.js /api/pc/rec (dshow/openal can't enumerate audio
# on this box; PortAudio/WASAPI can). Argv: --device <substr> --out <wav>
# --stopfile <path>. Prints "device=<resolved name>" on stdout first, then
# records; exits cleanly (WAV finalized) when the stopfile exists.
import os
import sys
import time
import wave

import sounddevice as sd


def arg(flag):
    return sys.argv[sys.argv.index(flag) + 1] if flag in sys.argv else None


def main():
    want = (arg('--device') or '').strip()
    out = arg('--out')
    stopfile = arg('--stopfile')
    if not out or not stopfile:
        print('usage: --device <substr> --out <wav> --stopfile <path>', file=sys.stderr)
        return 2

    inputs = [(i, d) for i, d in enumerate(sd.query_devices()) if d['max_input_channels'] > 0]
    idx = name = None
    for i, d in inputs:
        if want and want.lower() in d['name'].lower():
            idx, name = i, d['name']
            break
    if idx is None and want:
        print('warn: no input matching "%s" — falling back' % want, file=sys.stderr)
    if idx is None:
        # rank: named external mics first (Realtek stubs emit pinned garbage;
        # Intelligo/virtual emit silence — listed last as last resort)
        skip = ('cable', 'stereo mix', 'line in', 'midi', 'iriun', 'hands-free',
                'headset', '@system32', 'input ()', 'intelligo', 'virtual', 'realtek')
        pref = ('c922', 'pro stream', 'hyperx', 'solocast', 'usb')
        real = [(i, d) for i, d in inputs
                if not any(s in d['name'].lower() for s in skip)]
        real.sort(key=lambda t: 0 if any(p in t[1]['name'].lower() for p in pref) else 1)
        if real:
            idx, name = real[0][0], real[0][1]['name']
    if idx is None:
        print('error: no capture devices', file=sys.stderr)
        return 3
    sr = int(sd.query_devices(idx)['default_samplerate'])
    print('device=%s sr=%d' % (name, sr), flush=True)

    wf = wave.open(out, 'wb')
    wf.setnchannels(1)
    wf.setsampwidth(2)
    wf.setframerate(sr)

    def cb(indata, frames, t, status):
        pcm = (indata[:, 0] * 32767).clip(-32768, 32767).astype('int16')
        wf.writeframes(pcm.tobytes())

    try:
        with sd.InputStream(device=idx, channels=1, samplerate=sr, dtype='float32',
                            callback=cb, blocksize=8192):
            while not os.path.exists(stopfile):
                time.sleep(0.25)
    finally:
        wf.close()
        try:
            os.remove(stopfile)
        except OSError:
            pass
    print('saved', out)
    return 0


if __name__ == '__main__':
    sys.exit(main())
