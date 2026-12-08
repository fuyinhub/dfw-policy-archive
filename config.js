// DFW 华人商家政策速递存档站：后端 Data API 配置
//
// 后端未接通时，保持下面两项为空字符串。comments.js 检测到未配置时，
// 会把留言表单和“这个有用”按钮显示为“即将开通”并禁用，绝不显示假计数。
//
// 后端接通后，在有 AWS 凭证的电脑上跑 `aws amplifygen3 backend info --env production`
// 拿到后端地址和 publishable key，再填入下面两项，然后重新部署。
//
// 注意：下面这两个值是公开的（任何人打开网站都能在网页源码里看到），
// 所以这里只能放 Data API 地址和 publishable key，绝不能放任何密钥、密码或凭证。
window.DFW_CONFIG = {
  dataApiUrl: "",
  publishableKey: ""
};
