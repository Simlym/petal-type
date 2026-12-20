package main

import (
	"bytes"
	"context"
	"encoding/base64"
	"errors"
	"image/png"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/wailsapp/wails/v2/pkg/runtime"
)

// PhotoStore only writes camera PNGs to paths chosen in the native save dialog.
type PhotoStore struct{ ctx context.Context }

func (s *PhotoStore) Save(encoded string) (bool, error) {
	raw, err := base64.StdEncoding.DecodeString(encoded)
	if err != nil {
		return false, err
	}
	config, err := png.DecodeConfig(bytes.NewReader(raw))
	if err != nil || config.Width != 2400 || config.Height != 1500 {
		return false, errors.New("照片格式不正确")
	}
	dest, err := runtime.SaveFileDialog(s.ctx, runtime.SaveDialogOptions{
		Title:           "保存照片",
		DefaultFilename: "花瓣时光-" + time.Now().Format("20060102-150405") + ".png",
		Filters:         []runtime.FileFilter{{DisplayName: "PNG 图片", Pattern: "*.png"}},
	})
	if err != nil || dest == "" {
		return false, err
	}
	if filepath.Ext(dest) == "" {
		dest += ".png"
		if _, err := os.Stat(dest); !os.IsNotExist(err) {
			return false, errors.New("请换一个文件名")
		}
	}
	if !strings.EqualFold(filepath.Ext(dest), ".png") {
		return false, errors.New("请使用 .png 扩展名")
	}
	err = os.WriteFile(dest, raw, 0644)
	return err == nil, err
}
