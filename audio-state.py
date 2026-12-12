# Real Windows master mute + volume via pycaw (CoreAudio IMMDevice -> IAudioEndpointVolume).
# SendKeys can only WRITE state; this reads it back. Prints {"muted":bool,"volume":0-100}.
import json
from pycaw.pycaw import AudioUtilities

ev = AudioUtilities.GetSpeakers().EndpointVolume
print(json.dumps({"muted": bool(ev.GetMute()), "volume": round(ev.GetMasterVolumeLevelScalar() * 100)}))
