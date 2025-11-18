// correct-github-test.js - 使用正确的启动器测试GitHub
import { launchMyDefaultBrowser } from './my-launcher.js';

(async () => {
  console.log('🚀 正在使用正确启动器测试GitHub技能...');

  try {
    // 使用项目的启动器
    const context = await launchMyDefaultBrowser();
    const page = await context.newPage();

    console.log('📍 正在访问 GitHub...');
    await page.goto('https://github.com', { waitUntil: 'networkidle' });

    // 等待页面稳定
    await page.waitForTimeout(5000);

    console.log('🔍 正在检测登录状态...');

    // 多重检测登录状态
    let isLoggedIn = false;
    let username = '';

    // 方法1: 检查头像按钮
    try {
      const avatarButton = page.locator('button[aria-label="View profile and more"]').first();
      if (await avatarButton.isVisible({ timeout: 3000 })) {
        isLoggedIn = true;
        console.log('✅ 检测到头像按钮，可能已登录');
      }
    } catch (e) {
      console.log('⚠️ 未检测到头像按钮');
    }

    // 方法2: 检查meta标签
    try {
      const userLoginMeta = page.locator('meta[name="user-login"]').first();
      if (await userLoginMeta.isVisible({ timeout: 2000 })) {
        username = await userLoginMeta.getAttribute('content');
        if (username) {
          isLoggedIn = true;
          console.log(`✅ 检测到登录用户: ${username}`);
        }
      }
    } catch (e) {
      console.log('⚠️ 未检测到用户登录meta标签');
    }

    // 方法3: 检查是否有"Sign in"按钮
    try {
      const signInButton = page.locator('a[href="/login"]').first();
      if (await signInButton.isVisible({ timeout: 2000 })) {
        console.log('❌ 检测到Sign in按钮，未登录');
        isLoggedIn = false;
      }
    } catch (e) {
      console.log('✅ 未检测到Sign in按钮，可能已登录');
    }

    if (!isLoggedIn) {
      console.log('\n🔑 检测到未登录状态，请在浏览器中登录GitHub');
      console.log('👀 浏览器窗口已打开，请完成登录');
      console.log('⏳ 登录完成后，脚本将自动继续...');

      // 等待登录状态变化
      console.log('🔄 正在等待登录...');
      for (let i = 0; i < 30; i++) { // 最多等待30次，每次2秒
        await page.waitForTimeout(2000);

        try {
          const userLoginMeta = page.locator('meta[name="user-login"]').first();
          if (await userLoginMeta.isVisible({ timeout: 1000 })) {
            username = await userLoginMeta.getAttribute('content');
            if (username) {
              console.log(`✅ 检测到登录成功！用户: ${username}`);
              isLoggedIn = true;
              break;
            }
          }
        } catch (e) {
          // 继续等待
        }
        console.log(`⏳ 等待登录中... (${i + 1}/30)`);
      }
    }

    if (isLoggedIn) {
      console.log(`\n🎉 登录成功！用户: ${username || '未知'}`);

      // 获取仓库列表
      console.log('📚 正在获取仓库列表...');

      // 构建仓库页面URL
      const reposUrl = username ? `https://github.com/${username}?tab=repositories` : 'https://github.com/settings/repositories';

      await page.goto(reposUrl, { waitUntil: 'networkidle' });
      await page.waitForTimeout(3000);

      // 尝试多种选择器获取仓库
      let repos = [];

      const repoSelectors = [
        'a[itemprop="name codeRepository"]',
        '.js-repo-list a',
        '[data-testid="repository-list"] a',
        '.repo-list-item a',
        'a[href*="/' + (username || '') + '"]'
      ];

      for (const selector of repoSelectors) {
        try {
          const elements = await page.locator(selector).all();
          if (elements.length > 0) {
            const repoNames = await Promise.all(
              elements.map(async (el) => {
                try {
                  return await el.textContent();
                } catch (e) {
                  return '';
                }
              })
            );
            repos = repoNames.filter(name => name && name.trim() !== '');
            if (repos.length > 0) {
              console.log(`✅ 使用选择器 ${selector} 找到仓库`);
              break;
            }
          }
        } catch (e) {
          console.log(`⚠️ 选择器 ${selector} 未找到仓库`);
        }
      }

      if (repos.length > 0) {
        console.log(`\n🎯 找到 ${repos.length} 个仓库:`);
        console.log('=' .repeat(60));

        repos.slice(0, 20).forEach((repo, index) => {
          console.log(`${(index + 1).toString().padStart(2)}. ${repo.trim()}`);
        });

        if (repos.length > 20) {
          console.log(`    ... 还有 ${repos.length - 20} 个仓库`);
        }

        console.log('=' .repeat(60));
      } else {
        console.log('❌ 未能获取到仓库列表');
        console.log('💡 提示: 您可以在浏览器中手动查看仓库页面');
      }

      console.log('\n✅ GitHub技能测试完成！');
    } else {
      console.log('\n❌ 登录超时或失败');
      console.log('💡 请检查网络连接或手动完成登录');
    }

    console.log('\n🔄 浏览器将保持打开状态60秒供您查看...');
    await page.waitForTimeout(60000);

    await context.close();

  } catch (error) {
    console.error('\n❌ 执行错误:', error.message);
    console.error('🔍 详细信息:', error);
  }
})();