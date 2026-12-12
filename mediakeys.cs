// mediakeys.exe — intercept keyboard media keys (VK_MEDIA_*/play-pause/next/prev/stop)
// and route them through SMTC (GlobalSystemMediaTransportControlsSession) so they
// always hit the active media session regardless of focus. Swallows the original
// keypress so Windows' flaky built-in routing never sees it.
// Volume/mute keys are NOT intercepted — Windows handles those reliably itself.
// Compile:
//   csc /target:winexe /out:mediakeys.exe mediakeys.cs ^
//     /r:"C:\Program Files (x86)\Windows Kits\10\UnionMetadata\10.0.19041.0\Windows.winmd" ^
//     /r:System.Runtime.WindowsRuntime.dll
using System;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using Windows.Foundation;
using Windows.Media.Control;

static class MediaKeys
{
    // ---------- keyboard hook ----------
    delegate IntPtr HookProc(int nCode, IntPtr wParam, IntPtr lParam);
    [DllImport("user32.dll")] static extern IntPtr SetWindowsHookEx(int idHook, HookProc lpfn, IntPtr hMod, uint dwThreadId);
    [DllImport("user32.dll")] static extern IntPtr CallNextHookEx(IntPtr hhk, int nCode, IntPtr wParam, IntPtr lParam);
    [DllImport("user32.dll")] static extern bool GetMessage(out MSG lpMsg, IntPtr hWnd, uint wMsgFilterMin, uint wMsgFilterMax);
    [DllImport("user32.dll")] static extern bool TranslateMessage(ref MSG lpMsg);
    [DllImport("user32.dll")] static extern IntPtr DispatchMessage(ref MSG lpMsg);
    [DllImport("kernel32.dll")] static extern IntPtr GetModuleHandle(string lpModuleName);
    [DllImport("kernel32.dll")] static extern IntPtr CreateMutex(IntPtr lpMutexAttributes, bool bInitialOwner, string lpName);
    [DllImport("kernel32.dll")] static extern uint GetLastError();

    [StructLayout(LayoutKind.Sequential)]
    struct MSG { public IntPtr hwnd; public uint message; public IntPtr wParam; public IntPtr lParam; public uint time; public int x, y; }

    const int WH_KEYBOARD_LL = 13;
    const int WM_KEYDOWN = 0x100, WM_SYSKEYDOWN = 0x104, WM_QUIT = 0x12;
    const int VK_MEDIA_NEXT = 0xB0, VK_MEDIA_PREV = 0xB1, VK_MEDIA_STOP = 0xB2, VK_MEDIA_PLAYPAUSE = 0xB3;

    static readonly HookProc proc = HookCallback;
    static IntPtr hook = IntPtr.Zero;
    static readonly System.IO.StreamWriter dbg =
        new System.IO.StreamWriter(@"D:\junctions\windsurf\Clock\mediakeys-debug.log", true) { AutoFlush = true };

    static IntPtr HookCallback(int nCode, IntPtr wParam, IntPtr lParam)
    {
        if (nCode >= 0 && (wParam == (IntPtr)WM_KEYDOWN || wParam == (IntPtr)WM_SYSKEYDOWN))
        {
            int vk = Marshal.ReadInt32(lParam);
            // debug: log ALL keydowns briefly to find what the K710 media keys send
            dbg.WriteLine(DateTime.Now.ToString("HH:mm:ss.fff") + " vk=0x" + vk.ToString("X2") +
                " scan=0x" + Marshal.ReadInt32(lParam, 4).ToString("X2"));
            string act = null;
            switch (vk)
            {
                case VK_MEDIA_PLAYPAUSE: act = "playpause"; break;
                case VK_MEDIA_NEXT:      act = "next"; break;
                case VK_MEDIA_PREV:      act = "prev"; break;
                case VK_MEDIA_STOP:      act = "stop"; break;
            }
            if (act != null) { Handle(act); return (IntPtr)1; } // swallow original
        }
        return CallNextHookEx(hook, nCode, wParam, lParam);
    }

    // ---------- SMTC ----------
    static void Handle(string act)
    {
        Task.Run(async () =>
        {
            try
            {
                var mgr = await GlobalSystemMediaTransportControlsSessionManager.RequestAsync().AsTask();
                var s = mgr.GetCurrentSession();
                if (s == null) return;
                var t = s.GetType();
                string method = null;
                switch (act)
                {
                    case "playpause": method = t.GetMethod("TryTogglePlayPauseAsync") != null ? "TryTogglePlayPauseAsync" : "TryPlayPauseAsync"; break;
                    case "next":      method = t.GetMethod("TryNextAsync") != null ? "TryNextAsync" : "TrySkipNextAsync"; break;
                    case "prev":      method = t.GetMethod("TryPreviousAsync") != null ? "TryPreviousAsync" : "TrySkipPreviousAsync"; break;
                    case "stop":      method = "TryStopAsync"; break;
                }
                var m = t.GetMethod(method);
                if (m == null) return;
                var op = m.Invoke(s, null);
                // Try*Async returns IAsyncOperation<bool>; await it
                await ((IAsyncOperation<bool>)op).AsTask();
            }
            catch { /* no session or transient — swallow silently */ }
        });
    }

    [STAThread]
    static int Main()
    {
        // single instance — a second hook would double-fire every keypress
        CreateMutex(IntPtr.Zero, true, "Local\\DeskDeckMediaKeys");
        if (GetLastError() == 183) return 0; // ERROR_ALREADY_EXISTS
        hook = SetWindowsHookEx(WH_KEYBOARD_LL, proc, GetModuleHandle(null), 0);
        if (hook == IntPtr.Zero) return 1;
        MSG msg;
        while (GetMessage(out msg, IntPtr.Zero, 0, 0))
        {
            if (msg.message == WM_QUIT) break;
            TranslateMessage(ref msg);
            DispatchMessage(ref msg);
        }
        return 0;
    }
}
