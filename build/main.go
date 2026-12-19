// Run from the project root with "go run ./build" on Linux, macOS or Windows.
package main

import (
	"bytes"
	"debug/pe"
	"fmt"
	"image/png"
	"log"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"

	"github.com/tc-hib/winres"
	"github.com/tc-hib/winres/version"
)

const (
	target = "dist/PetalType.exe"
	tags   = "desktop,production,wv2runtime.error"
	object = "petal_windows_amd64.syso"
)

func check(err error) {
	if err != nil {
		log.Fatal(err)
	}
}

func goCommand(args ...string) *exec.Cmd {
	cmd := exec.Command(filepath.Join(runtime.GOROOT(), "bin", "go"), args...)
	cmd.Env = append(os.Environ(), "GOOS=windows", "GOARCH=amd64", "CGO_ENABLED=0")
	cmd.Stderr = os.Stderr
	return cmd
}

func main() {
	check(os.MkdirAll("dist", 0755))
	licenses := notices()
	check(os.WriteFile("dist/THIRD-PARTY-NOTICES.txt", licenses, 0644))
	writeResources(licenses)
	cmd := goCommand("build", "-trimpath", "-buildvcs=false", "-tags", tags,
		"-ldflags", "-s -w -H windowsgui", "-o", target, ".")
	cmd.Stdout = os.Stdout
	err := cmd.Run()
	check(os.Remove(object))
	check(err)
	verify()
	fmt.Println("Verified Windows x64 GUI binary:", target)
}

func writeResources(licenses []byte) {
	file, err := os.Open("build/appicon.png")
	check(err)
	defer file.Close()
	img, err := png.Decode(file)
	check(err)
	icon, err := winres.NewIconFromResizedImage(img, []int{16, 20, 24, 32, 40, 48, 64, 128, 256})
	check(err)

	var rs winres.ResourceSet
	check(rs.SetIcon(winres.ID(3), icon)) // Wails' window icon resource ID
	num := [4]uint16{0, 13, 0, 0}
	info := version.Info{FileVersion: num, ProductVersion: num}
	for _, lang := range []uint16{0x0804, 0x0409} {
		check(info.Set(lang, version.ProductName, "花瓣打字"))
		check(info.Set(lang, version.FileDescription, "花瓣打字 · Petal Type"))
		check(info.Set(lang, version.OriginalFilename, filepath.Base(target)))
		check(info.Set(lang, version.FileVersion, "0.13.0.0"))
		check(info.Set(lang, version.ProductVersion, "0.13.0"))
	}
	rs.SetVersionInfo(info)
	rs.SetManifest(winres.AppManifest{
		Identity:            winres.AssemblyIdentity{Name: "PetalType", Version: num},
		DPIAwareness:        winres.DPIPerMonitorV2,
		Compatibility:       winres.Win10AndAbove,
		UseCommonControlsV6: true,
		LongPathAware:       true,
	})
	check(rs.Set(winres.RT_RCDATA, winres.ID(1), 0, licenses))
	out, err := os.Create(object)
	check(err)
	check(rs.WriteObject(out, winres.ArchAMD64))
	check(out.Close())
}

// Collect notices for the actual Windows runtime dependencies, not build tools.
func notices() []byte {
	modules, err := goCommand("list", "-tags", tags, "-deps", "-f",
		"{{if and .Module (not .Module.Main)}}{{.Module.Path}} {{.Module.Version}}\t{{.Module.Dir}}{{end}}", ".").Output()
	check(err)
	var result bytes.Buffer
	seen := make(map[string]bool)
	data := append([]byte("Go\t"+runtime.GOROOT()+"\n"), modules...)
	for _, row := range strings.Split(string(data), "\n") {
		name, dir, found := strings.Cut(strings.TrimSuffix(row, "\r"), "\t")
		if !found || seen[name] {
			continue
		}
		seen[name] = true
		license, err := os.ReadFile(filepath.Join(dir, "LICENSE"))
		if os.IsNotExist(err) {
			license, err = os.ReadFile(filepath.Join(dir, "LICENSE.txt"))
		}
		check(err)
		fmt.Fprintf(&result, "=== %s ===\n\n%s\n\n", name, bytes.TrimSpace(license))
	}
	license, err := os.ReadFile("web/pinyin-pro.LICENSE")
	check(err)
	fmt.Fprintf(&result, "=== pinyin-pro 3.29.5 ===\n\n%s\n", license)
	return result.Bytes()
}

func verify() {
	file, err := pe.Open(target)
	check(err)
	defer file.Close()
	header, ok := file.OptionalHeader.(*pe.OptionalHeader64)
	if !ok || file.Machine != pe.IMAGE_FILE_MACHINE_AMD64 || header.Subsystem != pe.IMAGE_SUBSYSTEM_WINDOWS_GUI {
		log.Fatal("Expected a 64-bit Windows GUI application")
	}
	exe, err := os.Open(target)
	check(err)
	defer exe.Close()
	rs, err := winres.LoadFromEXE(exe)
	check(err)
	_, err = rs.GetIcon(winres.ID(3))
	check(err)
	if len(rs.Get(winres.RT_MANIFEST, winres.ID(1), winres.LCIDDefault)) == 0 ||
		len(rs.Get(winres.RT_VERSION, winres.ID(1), 0x0804)) == 0 ||
		len(rs.Get(winres.RT_RCDATA, winres.ID(1), 0)) == 0 {
		log.Fatal("Missing Windows resources")
	}
}
