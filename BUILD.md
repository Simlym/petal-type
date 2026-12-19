# 构建 Windows 客户端

目标为 64 位 Windows 10 和 Windows 11。桌面窗口使用 Wails v2 和系统的 [Microsoft Edge WebView2 运行时](https://developer.microsoft.com/microsoft-edge/webview2/)。如果运行时缺失或版本过低，程序会提示家长安装或更新，并退出。程序本身不会下载或安装运行时。

## 从源码生成程序

在 Windows、Linux 或 macOS 安装 [Go 1.26 或更高版本](https://go.dev/dl/)，然后在项目根目录执行以下命令。首次构建需要联网下载已锁定版本的 Go 依赖。

```sh
go run ./build
```

- `dist/PetalType.exe` 是免安装的 x64 图形程序。构建过程会将 `web/` 内的资源嵌入可执行文件，并加入应用图标、版本信息、DPI 感知清单和第三方许可。
- `dist/THIRD-PARTY-NOTICES.txt` 是相同的许可文本，便于随压缩包分发。
- 更改页面或图像后需要重新构建。修改图标时同时更新 `web/icon.svg` 和 `build/appicon.png`，后者建议使用 256 × 256 的透明 PNG。
- 发布版本使用 `desktop,production,wv2runtime.error` 标签，无需 Wails CLI、Node.js 或 C 编译器。构建脚本会回读可执行文件，检查架构、GUI 子系统、图标、应用清单、版本和许可资源。

## 在 Windows 上验收

1. 在已安装 WebView2 的测试机上断网启动程序，确认页面、图片、声音都可用，打开时没有额外浏览器窗口和命令行窗口。
2. 试用 100% 和 150% 显示缩放比例，检查标题栏、虚拟键盘和弹窗。可用桌面小于默认窗口时程序会尝试最大化。
3. 使用实体键盘完成一关，最小化后再次启动，确认只保留一个练习窗口。
4. 关闭并重新打开应用，检查保存的进度与偏好。数据由 WebView2 保存在当前用户的 `%LOCALAPPDATA%\PetalType\WebView2` 中，独立于浏览器版。
5. 构建脚本没有执行代码签名。面向公众发布前可用自己的证书签名并重新校验安装包。
