Page({
  data: {
    text: "AI实时分析中",
    interval: 3000,
    timer: null,
    API_KEY: "bce-v3/ALTAK-uZqUc31JB3nG1mnIrZm4s/d990545c80934a8d6379306ef8616dfd64304820",
    model: "ernie-4.5-turbo-vl"
  },

  onReady() {
    // 初始化相机
    this.camera = wx.createCameraContext();
    // 申请相机权限
    this.getCameraAuth();
  },

  // 新增：相机权限申请（修复授权失败）
  getCameraAuth() {
    wx.getSetting({
      success: (res) => {
        if (!res.authSetting['scope.camera']) {
          wx.authorize({
            scope: 'scope.camera',
            success: () => this.startAnalyze(),
            fail: () => this.setData({ text: "请开启相机权限" })
          })
        } else {
          this.startAnalyze();
        }
      }
    })
  },

  startAnalyze() {
    const timer = setInterval(() => {
      this.takePhoto();
    }, this.data.interval);
    this.setData({ timer });
  },

  takePhoto() {
    this.camera.takePhoto({
      quality: 'low',
      fileType: 'jpg',
      success: (res) => {
        wx.getFileSystemManager().readFile({
          filePath: res.tempImagePath,
          encoding: 'base64',
          success: (file) => this.callBaiduAI(file.data)
        });
      }
    });
  },

  callBaiduAI(base64) {
    wx.request({
      url: "https://qianfan.baidubce.com/v2/chat/completions",
      method: "POST",
      header: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + this.data.API_KEY,
        "Host": "qianfan.baidubce.com"
      },
      data: {
        "model": this.data.model,
        "messages": [{
          "role": "user",
          "content": [
            { type: "image_url", image_url: { url: "data:image/jpeg;base64," + base64 } },
            { type: "text", text: "摄影画面指导，15字内，简洁口语化" }
          ]
        }]
      },
      success: (res) => {
        const result = res.data?.choices?.[0]?.message?.content || "分析中";
        this.setData({ text: result });
        wx.showToast({ title: result, icon: "none" });
      }
    });
  },

  // ✅ 修复：补上WXML绑定的相机错误函数（核心！）
  onCameraError(e) {
    console.log("相机错误", e);
    this.setData({ text: "相机异常，请重试" });
  },

  onUnload() {
    clearInterval(this.data.timer);
  }
});