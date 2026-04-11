Page({
  data: {
    currentSlide: 0
  },
  
  onSlideChange(e) {
    this.setData({
      currentSlide: e.detail.current
    });
  },
  
  startUsing() {
    // 标记引导已完成
    wx.setStorageSync('guideCompleted', true);
    
    // 跳转到相机页面
    wx.navigateTo({
      url: '/pages/index/index'
    });
  }
});