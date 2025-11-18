// test-local.js - 测试本地网站访问
import { launchMyDefaultBrowser, sessionExists, getSessionPath } from './my-launcher.js';

(async () => {
  try {
    console.log(`会话状态: ${sessionExists() ? '存在' : '不存在'}`);
    console.log(`会话路径: ${getSessionPath()}`);

    const context = await launchMyDefaultBrowser();
    const page = await context.newPage();

    // 测试访问百度（国内网站）
    console.log('正在访问百度...');
    await page.goto('https://www.baidu.com', { waitUntil: 'networkidle' });

    console.log('✅ 成功访问百度！');

    // 等待5秒
    await page.waitForTimeout(5000);

    // 关闭浏览器
    await context.close();
    console.log('浏览器已关闭，会话已保存。');

  } catch (error) {
    console.error('执行过程中发生错误:', error);
    process.exit(1);
  }
})();