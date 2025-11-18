// network-test.js - 简单的网络连接测试
import { chromium } from 'playwright';

(async () => {
  console.log('🌐 正在测试网络连接...');

  const testSites = [
    'https://www.baidu.com',
    'https://httpbin.org/get',
    'https://www.example.com',
    'https://github.com'
  ];

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();

  for (const site of testSites) {
    try {
      console.log(`📍 正在测试 ${site}...`);
      const page = await context.newPage();

      const response = await page.goto(site, {
        waitUntil: 'domcontentloaded',
        timeout: 10000
      });

      console.log(`✅ ${site} - 状态码: ${response.status()}`);
      await page.close();

    } catch (error) {
      console.log(`❌ ${site} - 错误: ${error.message}`);
    }
  }

  await browser.close();
  console.log('🏁 网络测试完成');
})();