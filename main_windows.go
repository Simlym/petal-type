package main

import (
	"context"
	"embed"
	"os"
	"path/filepath"
	"unsafe"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
	"github.com/wailsapp/wails/v2/pkg/options/windows"
	"github.com/wailsapp/wails/v2/pkg/runtime"
	win32 "golang.org/x/sys/windows"
)

//go:embed web
var frontend embed.FS

const title = "花瓣打字"

func main() {
	cache, err := os.UserCacheDir()
	if err != nil {
		fail("无法找到 Windows 本地用户目录。请检查 LOCALAPPDATA 设置。")
	}
	dataPath := filepath.Join(cache, "PetalType", "WebView2")
	if err := os.MkdirAll(dataPath, 0700); err != nil {
		fail("无法创建本地存档目录。请检查用户目录权限。\n" + err.Error())
	}
	messages := windows.DefaultMessages()
	messages.Error = title
	messages.ContactAdmin = "请家长从微软官网安装或更新 Microsoft Edge WebView2 运行时，再打开花瓣打字。"
	messages.Webview2NotInstalled = "请先安装 WebView2 运行时。"
	messages.WebView2ProcessCrash = "显示组件意外关闭，请重新打开花瓣打字。"

	ready := make(chan struct{})
	var window context.Context
	photos := &PhotoStore{}
	app := &options.App{
		Bind:             []interface{}{photos},
		Title:            title,
		Width:            1200,
		Height:           850,
		MinWidth:         900,
		MinHeight:        650,
		BackgroundColour: options.NewRGB(255, 249, 245),
		AssetServer:      &assetserver.Options{Assets: frontend},
		DragAndDrop:      &options.DragAndDrop{DisableWebViewDrop: true},
		Windows: &windows.Options{
			WebviewUserDataPath: dataPath,
			WindowClassName:     "PetalTypeWindow",
			Messages:            messages,
			Theme:               windows.Light,
			DLLSearchPaths:      windows.DLLSearchSystem32,
		},
		OnStartup: func(ctx context.Context) {
			window = ctx
			photos.ctx = ctx
			close(ready)
		},
		SingleInstanceLock: &options.SingleInstanceLock{
			UniqueId: "99a12cec-d39a-4755-8a2a-4c5dabed3c21",
			OnSecondInstanceLaunch: func(_ options.SecondInstanceData) {
				<-ready
				if runtime.WindowIsMinimised(window) {
					runtime.WindowUnminimise(window)
				}
				runtime.WindowShow(window)
			},
		},
	}
	fitToDesktop(app)
	if err := wails.Run(app); err != nil {
		// The wv2runtime.error build already displayed the translated runtime prompt.
		if err.Error() == messages.Webview2NotInstalled {
			os.Exit(1)
		}
		fail("启动失败，请检查 WebView2 运行时和用户目录。\n" + err.Error())
	}
}

func fail(message string) {
	win32.MessageBox(0, win32.StringToUTF16Ptr(message), win32.StringToUTF16Ptr(title), win32.MB_ICONERROR)
	os.Exit(1)
}

// Wails takes logical pixels. Keep the title bar reachable on scaled laptop displays.
func fitToDesktop(app *options.App) {
	user32 := win32.NewLazySystemDLL("user32.dll")
	const spiGetWorkArea = 0x0030
	var rect win32.Rect
	ok, _, _ := user32.NewProc("SystemParametersInfoW").Call(spiGetWorkArea, 0, uintptr(unsafe.Pointer(&rect)), 0)
	getDPI := user32.NewProc("GetDpiForSystem")
	if ok == 0 || getDPI.Find() != nil {
		app.WindowStartState = options.Maximised
		return
	}
	dpi, _, _ := getDPI.Call()
	if dpi == 0 {
		return
	}
	width := int(rect.Right-rect.Left) * 96 / int(dpi)
	height := int(rect.Bottom-rect.Top) * 96 / int(dpi)
	if width < app.Width || height < app.Height {
		app.WindowStartState = options.Maximised
		app.Width, app.Height = min(app.Width, width), min(app.Height, height)
		app.MinWidth, app.MinHeight = min(app.MinWidth, width), min(app.MinHeight, height)
	}
}
