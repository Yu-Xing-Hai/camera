Page({
  data: {
    text: "AI实时分析中",
    interval: 3000,
    timer: null,
    API_KEY: "ALTAK-ExOQetPVvFlR1MaX0IncE/4c4f9e51005b94d7a7d8ee76c12cf21b54ff3b9b",
    model: "ernie-4.5-turbo-vl",
    showFocusRing: false,
    focusX: 0,
    focusY: 0,
    sceneIdentified: false,
    currentScene: "",
    
    showDistancePrompt: false,
    distanceText: "",
    distanceType: "",
    
    showAimingSystem: false,
    targetDotX: 0,
    targetDotY: 0,
    focusDotX: 0,
    focusDotY: 0,
    showDirectionArrow: false,
    arrowX: 0,
    arrowY: 0,
    arrowRotation: 0,
    
    showMultiFacePrompt: false,
    showFaceLabels: false,
    faceLabels: [],
    selectedFaceIndex: 0,
    
    isAligned: false,
    alignedStartTime: 0,
    
    ttsEnabled: true,
    
    cameraReady: false,
    showGreenCircleHint: false,
    greenCircleHintText: ""
  },

  onReady() {
    // 检查是否已完成引导
    const guideCompleted = wx.getStorageSync('guideCompleted');
    if (!guideCompleted) {
      // 首次启动，跳转到引导页面
      wx.navigateTo({
        url: '/pages/guide/guide'
      });
      return;
    }
    
    this.camera = wx.createCameraContext();
    this.getSystemInfo();
    // 直接调用getCameraAuth，不依赖相机准备好事件
    this.getCameraAuth();
  },

  getSystemInfo() {
    wx.getSystemInfo({
      success: (res) => {
        this.screenWidth = res.screenWidth;
        this.screenHeight = res.screenHeight;
        this.screenArea = this.screenWidth * this.screenHeight;
        console.log('屏幕尺寸设置完成:', this.screenWidth, this.screenHeight);
      },
      fail: (err) => {
        console.log('获取系统信息失败', err);
        this.screenWidth = 375;
        this.screenHeight = 667;
        this.screenArea = this.screenWidth * this.screenHeight;
      }
    });
  },

  onCameraReady() {
    console.log('相机已准备好');
    this.setData({ cameraReady: true });
    if (this.camera) {
      this.camera.setFocusMode && this.camera.setFocusMode('continuous');
    }
    // 相机准备好后开始人脸检测
    this.startFaceDetection();
  },

  onReady() {
    // 检查是否已完成引导
    const guideCompleted = wx.getStorageSync('guideCompleted');
    if (!guideCompleted) {
      // 首次启动，跳转到引导页面
      wx.navigateTo({
        url: '/pages/guide/guide'
      });
      return;
    }
    
    this.camera = wx.createCameraContext();
    this.getSystemInfo();
    // 直接调用getCameraAuth，不依赖相机准备好事件
    this.getCameraAuth();
  },

  onCameraReady() {
    console.log('相机已准备好');
    this.setData({ cameraReady: true });
    if (this.camera) {
      this.camera.setFocusMode && this.camera.setFocusMode('continuous');
    }
    // 相机准备好后开始人脸检测
    this.startFaceDetection();
  },

  startFaceDetection() {
    console.log('开始人脸检测，当前cameraReady状态:', this.data.cameraReady);
    // 立即执行一次，然后再设置定时器
    if (this.data.cameraReady) {
      this.detectFaces();
    } else {
      console.log('相机未准备好，等待...');
    }
    // 设置定时器，定期检查相机状态
    const timer = setInterval(() => {
      console.log('定时器检查，cameraReady状态:', this.data.cameraReady);
      if (this.data.cameraReady) {
        this.detectFaces();
      }
    }, 3000);
    this.setData({ timer });
  },

  detectFaces() {
    console.log('执行detectFaces，camera:', !!this.camera, 'cameraReady:', this.data.cameraReady);
    
    if (!this.camera) {
      console.log('相机未创建');
      this.setData({ text: "相机初始化中..." });
      return;
    }
    
    if (!this.data.cameraReady) {
      console.log('相机未准备好');
      this.setData({ text: "相机准备中..." });
      return;
    }
    
    console.log('相机准备就绪，开始拍照');
    this.camera.takePhoto({
      quality: 'low',
      fileType: 'jpg',
      success: (res) => {
        console.log('拍照成功，开始读取文件');
        wx.getFileSystemManager().readFile({
          filePath: res.tempImagePath,
          encoding: 'base64',
          success: (file) => {
            console.log('读取文件成功，开始调用API');
            this.callBaiduAI(file.data);
          },
          fail: (err) => {
            console.log('读取文件失败', err);
            this.setData({ text: "分析失败，请重试" });
          }
        });
      },
      fail: (err) => {
        console.log('拍照失败', err);
        this.setData({ text: "相机异常，请重试" });
      }
    });
  },

  callBaiduAI(base64) {
    let prompt = "";
    
    if (!this.data.sceneIdentified) {
      prompt = "你是一位专业摄影指导师。请分析当前画面，识别拍摄场景类型（如：人像、风景、美食、建筑、街拍、夜景等）。只回答场景名称，控制在10字以内。例如：'人像拍摄'、'风景拍摄'、'美食拍摄'。";
    } else {
      const scene = this.data.currentScene;
      prompt = `你是一位专业摄影指导师。当前拍摄场景是：${scene}。请分析当前画面的构图、光线、角度等问题，然后给出一个具体的调整建议。建议必须是具体的动作指令，例如：'向后走两步'、'向右移两步'、'抬高手机'、'向左转一点'、'蹲下拍摄'、'靠近主体'、'调整拍摄角度'、'寻找更好光线'。只给一个建议，控制在15字以内，口语化表达。不要给理论解释，只给具体动作。`;
    }
    
    console.log('开始调用百度AI API，场景识别状态:', this.data.sceneIdentified);
    console.log('API_KEY:', this.data.API_KEY ? '已设置' : '未设置');
    console.log('Model:', this.data.model);
    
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
            { type: "text", text: prompt }
          ]
        }]
      },
      success: (res) => {
        console.log('API响应:', res);
        
        if (res.statusCode !== 200) {
          console.log('API请求失败，状态码:', res.statusCode);
          console.log('API错误信息:', res.data);
          this.setData({ text: "分析失败，请检查API余额" });
          return;
        }
        
        const result = res.data?.choices?.[0]?.message?.content || "分析中";
        console.log('AI分析结果:', result);
        
        if (!this.data.sceneIdentified) {
          console.log('首次识别场景:', result);
          
          // 检查是否无法识别场景
          if (result.includes('无法识别') || result.includes('无法确定')) {
            console.log('场景无法识别，使用默认场景：人像拍摄');
            this.setData({ 
              currentScene: '人像拍摄',
              sceneIdentified: true,
              text: '识别场景：人像拍摄（默认）',
              showGreenCircleHint: true,
              greenCircleHintText: '绿圈：请将人物眼睛对准绿圈'
            }, () => {
              // 确保数据更新后再计算位置
              this.calculateTargetPosition();
              // 确保显示瞄准系统
              this.setData({ showAimingSystem: true });
              // 3秒后隐藏绿圈提示
              setTimeout(() => {
                this.setData({ showGreenCircleHint: false });
              }, 3000);
            });
          } else if (result.includes('人像') || result.includes('人物') || result.includes('人')) {
            this.setData({ 
              currentScene: result,
              sceneIdentified: true,
              text: `识别场景：${result}`,
              showGreenCircleHint: true,
              greenCircleHintText: '绿圈：请将人物眼睛对准绿圈'
            }, () => {
              // 确保数据更新后再计算位置
              this.calculateTargetPosition();
              // 确保显示瞄准系统
              this.setData({ showAimingSystem: true });
              // 3秒后隐藏绿圈提示
              setTimeout(() => {
                this.setData({ showGreenCircleHint: false });
              }, 3000);
            });
          } else if (result.includes('风景') || result.includes('自然') || result.includes('户外')) {
            this.setData({ 
              currentScene: result,
              sceneIdentified: true,
              text: `识别场景：${result}`,
              showGreenCircleHint: true,
              greenCircleHintText: '绿圈：请将主要景物对准绿圈'
            }, () => {
              // 确保数据更新后再计算位置
              this.calculateTargetPosition();
              // 确保显示瞄准系统
              this.setData({ showAimingSystem: true });
              // 3秒后隐藏绿圈提示
              setTimeout(() => {
                this.setData({ showGreenCircleHint: false });
              }, 3000);
            });
          } else {
            this.setData({ 
              currentScene: result,
              sceneIdentified: true,
              text: `识别场景：${result}`,
              showGreenCircleHint: true,
              greenCircleHintText: '绿圈：请将主体中心对准绿圈'
            }, () => {
              // 确保数据更新后再计算位置
              this.calculateTargetPosition();
              // 确保显示瞄准系统
              this.setData({ showAimingSystem: true });
              // 3秒后隐藏绿圈提示
              setTimeout(() => {
                this.setData({ showGreenCircleHint: false });
              }, 3000);
            });
          }
        } else {
          // 只显示AI回复内容，不显示绿圈含义
          this.setData({ 
            text: result
          });
        }
        
        this.simulateFaceDetection();
      },
      fail: (err) => {
        console.log('API请求失败', err);
        this.setData({ text: "分析失败，请重试" });
      }
    });
  },

  simulateFaceDetection() {
    const scene = this.data.currentScene;
    
    try {
      if (scene.includes('人像') || scene.includes('人物') || scene.includes('人')) {
        this.simulatePortraitMode();
      } else if (scene.includes('风景') || scene.includes('自然') || scene.includes('户外')) {
        this.simulateLandscapeMode();
      } else {
        this.simulateGeneralMode();
      }
    } catch (e) {
      console.log('模拟人脸检测失败', e);
    }
  },

  simulatePortraitMode() {
    // 只生成一个人脸，确保UI显示清晰
    const faces = [{
      x: 250,
      y: 350,
      width: 150,
      height: 180
    }];
    
    this.processFaces(faces);
  },

  simulateLandscapeMode() {
    const objects = [{
      x: 200 + Math.random() * 400,
      y: 400 + Math.random() * 300,
      width: 150 + Math.random() * 100,
      height: 200 + Math.random() * 150
    }];
    
    this.processFaces(objects);
  },

  simulateGeneralMode() {
    const objects = [{
      x: 250 + Math.random() * 300,
      y: 350 + Math.random() * 350,
      width: 120 + Math.random() * 80,
      height: 150 + Math.random() * 100
    }];
    
    this.processFaces(objects);
  },

  processFaces(faces) {
    try {
      if (!faces || faces.length === 0) {
        this.setData({
          showDistancePrompt: true,
          distanceText: "未检测到主体",
          distanceType: "far",
          showAimingSystem: false,
          showMultiFacePrompt: false,
          showFaceLabels: false
        });
        return;
      }
      
      // 直接处理单个人脸，确保UI显示清晰
      this.handleSingleFace(faces[0]);
    } catch (e) {
      console.log('处理人脸数据失败', e);
      this.setData({
        showDistancePrompt: true,
        distanceText: "处理数据失败",
        distanceType: "far",
        showAimingSystem: false
      });
    }
  },

  handleMultipleFaces(faces) {
    const labels = faces.map((face, index) => ({
      label: (index + 1).toString(),
      x: face.x + face.width / 2,
      y: face.y + face.height / 2,
      selected: index === this.data.selectedFaceIndex
    }));
    
    this.setData({
      showMultiFacePrompt: true,
      showFaceLabels: true,
      faceLabels: labels
    });
    
    setTimeout(() => {
      this.setData({ showMultiFacePrompt: false });
    }, 3000);
    
    this.handleSingleFace(faces[this.data.selectedFaceIndex]);
  },

  handleSingleFace(face) {
    const faceArea = face.width * face.height;
    const ratio = faceArea / this.screenArea;
    const scene = this.data.currentScene;
    
    // 根据场景类型设置不同的距离阈值
    let minRatio, maxRatio;
    if (scene.includes('人像') || scene.includes('人物') || scene.includes('人')) {
      minRatio = 0.08; // 人像<8%提示走近
      maxRatio = 0.35; // 人像>35%提示离远
    } else if (scene.includes('风景') || scene.includes('自然') || scene.includes('户外')) {
      minRatio = 0.05; // 风景<5%提示走近
      maxRatio = 0.5;  // 风景>50%提示离远
    } else {
      minRatio = 0.08;
      maxRatio = 0.35;
    }
    
    if (ratio < minRatio) {
      this.setData({
        showDistancePrompt: true,
        distanceText: "走近一点",
        distanceType: "far",
        showAimingSystem: false
      });
      this.playTTS("太远了，走近一点");
    } else if (ratio > maxRatio) {
      this.setData({
        showDistancePrompt: true,
        distanceText: "离远一点",
        distanceType: "close",
        showAimingSystem: false
      });
      this.playTTS("太近了，离远一点");
    } else {
      this.setData({
        showDistancePrompt: false,
        showAimingSystem: true
      });
    }
  },

  calculateTargetPosition() {
    const scene = this.data.currentScene;
    
    // 确保屏幕尺寸已设置
    if (!this.screenWidth || !this.screenHeight) {
      console.log('屏幕尺寸未设置，使用默认值');
      this.screenWidth = 375;
      this.screenHeight = 667;
    }
    
    let targetPos;
    
    // 更宽松的场景识别匹配
    if (scene.includes('人像') || scene.includes('人物') || scene.includes('人')) {
      // 人像模式：定位点位于右上黄金分割点（x: 0.67, y: 0.33）
      // 建议：将人物的眼睛或面部中心对准此点
      targetPos = { x: 0.67, y: 0.33 };
    } else if (scene.includes('风景') || scene.includes('自然') || scene.includes('户外')) {
      // 风景模式：定位点位于左下三分交叉点（x: 0.33, y: 0.67）
      // 建议：将主要景物或地平线对准此点
      targetPos = { x: 0.33, y: 0.67 };
    } else {
      // 其他模式：定位点位于屏幕中心（x: 0.5, y: 0.5）
      // 建议：将主体中心对准此点
      targetPos = { x: 0.5, y: 0.5 };
    }
    
    const targetDotX = targetPos.x * this.screenWidth;
    const targetDotY = targetPos.y * this.screenHeight;
    
    console.log('计算目标位置:', scene, targetPos, targetDotX, targetDotY);
    
    this.setData({
      targetDotX: targetDotX,
      targetDotY: targetDotY
    });
  },



  onFaceLabelTap(e) {
    const index = parseInt(e.currentTarget.dataset.index);
    this.setData({ selectedFaceIndex: index });
    
    const labels = this.data.faceLabels.map((label, i) => ({
      ...label,
      selected: i === index
    }));
    
    this.setData({ faceLabels: labels });
    this.calculateTargetPosition();
  },

  onShutterTap() {
    this.camera.takePhoto({
      quality: 'high',
      fileType: 'jpg',
      success: (res) => {
        wx.saveImageToPhotosAlbum({
          filePath: res.tempImagePath,
          success: () => {
            if (this.data.isAligned) {
              wx.showToast({
                title: '完美构图',
                icon: 'success',
                duration: 1000
              });
            } else {
              wx.showToast({
                title: '已保存到相册',
                icon: 'success',
                duration: 1000
              });
            }
          },
          fail: (err) => {
            wx.showToast({
              title: '保存失败',
              icon: 'none'
            });
          }
        });
      }
    });
  },

  onCameraTap(e) {
    const { x, y } = e.detail || { x: this.screenWidth / 2, y: this.screenHeight / 2 };
    
    this.setData({
      showFocusRing: true,
      focusX: x,
      focusY: y
    });
    
    setTimeout(() => {
      this.setData({ showFocusRing: false });
    }, 800);
  },

  getCameraAuth() {
    wx.getSetting({
      success: (res) => {
        if (!res.authSetting['scope.camera']) {
          wx.authorize({
            scope: 'scope.camera',
            success: () => this.startFaceDetection(),
            fail: () => {
              console.log('相机权限授权失败');
              this.startFaceDetection(); // 即使授权失败也启动分析
            }
          })
        } else {
          this.startFaceDetection();
        }
      },
      fail: (err) => {
        console.log('获取设置失败', err);
        this.startFaceDetection(); // 即使获取设置失败也启动分析
      }
    })
  },

  onCameraError(e) {
    console.log("相机错误", e);
    this.setData({ text: "相机异常，请重试" });
  },

  playTTS(text) {
    if (!this.ttsEnabled) return;
    
    try {
      const innerAudioContext = wx.createInnerAudioContext();
      innerAudioContext.src = `https://tts.baidu.com/text2audio?lan=zh&ie=UTF-8&spd=5&text=${encodeURIComponent(text)}`;
      innerAudioContext.play();
      innerAudioContext.onEnded(() => {
        innerAudioContext.destroy();
      });
      innerAudioContext.onError(() => {
        innerAudioContext.destroy();
      });
    } catch (e) {
      console.log('TTS播放失败', e);
    }
  },

  onUnload() {
    if (this.data.timer) {
      clearInterval(this.data.timer);
      this.setData({ timer: null });
    }
  }
});