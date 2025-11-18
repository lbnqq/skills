// quick-test.js - 快速测试GitHub访问
import { chromium } from 'playwright';

(async () => {
  console.log('🚀 正在启动GitHub技能测试...');

  try {
    // 启动浏览器
    const browser = await chromium.launch({
      headless: false, // 显示浏览器窗口
      args: ['--disable-blink-features=AutomationControlled']
    });

    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 }
    });

    const page = await context.newPage();

    console.log('📍 正在访问 GitHub...');
    await page.goto('https://github.com');

    // 等待页面加载
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);

    console.log('🔍 正在检测登录状态...');

    // 检查是否有登录按钮或头像
    const signInButton = page.locator('a[href="/login"]').first();
    const avatarButton = page.locator('meta[name="user-login"]');

    const isSignInVisible = await signInButton.isVisible().catch(() => false);

    if (isSignInVisible) {
      console.log('❌ 检测到未登录状态');
      console.log('🔗 请在浏览器中登录GitHub，然后按任意键继续...');

      // 等待用户输入
      await new Promise(resolve => {
        process.stdin.once('data', resolve);
      });
    }

    // 获取用户名
    const username = await page.getAttribute('meta[name="user-login"]', 'content').catch(() => '未知');
    console.log(`✅ 检测到登录用户: ${username}`);

    // 导航到仓库页面
    console.log('📚 正在获取仓库列表...');
    await page.goto(`https://github.com/${username}?tab=repositories`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);

    // 获取仓库名称
    const repos = await page.locator('a[itemprop="name codeRepository"]').allTextContents();

    console.log(`\n🎉 找到 ${repos.length} 个仓库:`);
    console.log('=' .repeat(50));

    repos.forEach((repo, index) => {
      console.log(`${index + 1}. ${repo.trim()}`);
    });

    console.log('=' .repeat(50));
    console.log('✅ GitHub技能测试完成！');

    // 保持浏览器打开一段时间供查看
    console.log('🔄 浏览器将在30秒后关闭...');
    await page.waitForTimeout(30000);

    await browser.close();

  } catch (error) {
    console.error('❌ 错误:', error.message);
  }
})();