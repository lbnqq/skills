// stealth-github-test.js - 使用隐身模式访问GitHub
import { chromium } from 'playwright';

(async () => {
  console.log('🕵️ 正在尝试隐身模式访问GitHub...');

  try {
    const browser = await chromium.launch({
      headless: false, // 必须显示浏览器
      args: [
        '--disable-blink-features=AutomationControlled',
        '--disable-dev-shm-usage',
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-infobars',
        '--window-size=1920,1080',
        '--user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      ]
    });

    const context = await browser.newContext({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      viewport: { width: 1920, height: 1080 },
      locale: 'zh-CN',
      timezoneId: 'Asia/Shanghai'
    });

    const page = await context.newPage();

    // 移除自动化检测标记
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'webdriver', {
        get: () => undefined,
      });
    });

    console.log('📍 正在访问 GitHub...');
    await page.goto('https://github.com', {
      waitUntil: 'domcontentloaded',
      timeout: 15000
    });

    console.log('✅ GitHub页面加载成功！');
    await page.waitForTimeout(3000);

    console.log('🔍 正在检测登录状态...');

    // 检查登录状态
    try {
      // 检查是否有用户名meta标签
      const usernameMeta = await page.locator('meta[name="user-login"]').getAttribute('content');
      if (usernameMeta) {
        console.log(`✅ 检测到登录用户: ${usernameMeta}`);

        // 获取仓库列表
        console.log('📚 正在获取仓库列表...');
        await page.goto(`https://github.com/${usernameMeta}?tab=repositories`);
        await page.waitForLoadState('domcontentloaded');
        await page.waitForTimeout(3000);

        // 尝试获取仓库
        const repos = await page.locator('a[itemprop="name codeRepository"]').allTextContents();

        if (repos.length > 0) {
          console.log(`\n🎉 找到 ${repos.length} 个仓库:`);
          console.log('=' .repeat(50));
          repos.slice(0, 20).forEach((repo, index) => {
            console.log(`${(index + 1).toString().padStart(2)}. ${repo.trim()}`);
          });
          console.log('=' .repeat(50));
        } else {
          console.log('⚠️ 未找到仓库，请检查页面内容');
        }

      } else {
        console.log('❌ 未检测到登录状态');
        console.log('👀 请在浏览器中手动登录GitHub');
      }
    } catch (error) {
      console.log('⚠️ 检测登录状态时出错:', error.message);
    }

    console.log('\n✅ 测试完成！浏览器将保持打开60秒...');
    await page.waitForTimeout(60000);

    await browser.close();

  } catch (error) {
    console.error('❌ 错误:', error.message);
  }
})();