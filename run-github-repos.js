// run-github-repos.js - 简化的仓库获取脚本，带登录处理
import { launchMyDefaultBrowser } from './my-launcher.js';

(async () => {
  try {
    console.log('🚀 正在启动GitHub技能...');

    // 1. 启动浏览器
    const context = await launchMyDefaultBrowser();
    const page = await context.newPage();

    // 2. 访问GitHub
    console.log('📍 正在访问 GitHub...');
    await page.goto('https://github.com');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(5000);

    // 3. 检查登录状态
    let isLoggedIn = false;
    console.log('🔍 正在检测登录状态...');

    try {
      // 检查是否显示"Sign in"按钮
      const signInButton = await page.locator('a[href="/login"]').first();
      const isSignInVisible = await signInButton.isVisible({ timeout: 2000 });

      // 检查是否有头像按钮
      const avatarButton = await page.locator('button[aria-label="View profile and more"]').first();
      const isAvatarVisible = await avatarButton.isVisible({ timeout: 2000 });

      if (isAvatarVisible && !isSignInVisible) {
        isLoggedIn = true;
        console.log('✅ 已登录GitHub');
      } else {
        console.log('❌ 未登录GitHub');
      }
    } catch (e) {
      console.log('登录状态检测失败:', e.message);
    }

    // 4. 处理登录
    if (!isLoggedIn) {
      console.log('🔐 需要登录GitHub');
      console.log('>>> 请在浏览器中完成登录流程');
      console.log('>>> 登录完成后，脚本将自动继续');

      // 等待用户手动登录
      await page.waitForFunction(() => {
        // 检查是否有头像按钮或没有Sign in按钮
        const avatar = document.querySelector('button[aria-label="View profile and more"]');
        const signIn = document.querySelector('a[href="/login"]');
        return avatar && avatar.offsetParent !== null && (!signIn || signIn.offsetParent === null);
      }, { timeout: 300000 }); // 等待最多5分钟

      console.log('🎉 登录成功！');
    }

    // 5. 获取用户名
    console.log('👤 正在获取用户名...');
    let username = '';

    try {
      const userSelectors = [
        'button[aria-label="View profile and more"]',
        '.Header-link--profile',
        '[data-test-selector="profile-dropdown"]'
      ];

      for (const selector of userSelectors) {
        try {
          const element = await page.locator(selector).first();
          if (await element.isVisible({ timeout: 1000 })) {
            const href = await element.getAttribute('href');
            username = href ? href.replace('/', '').split('?')[0] : '';
            if (username) {
              console.log(`✅ 获取到用户名: ${username}`);
              break;
            }
          }
        } catch (e) {
          continue;
        }
      }
    } catch (e) {
      console.log('获取用户名失败，将尝试访问通用页面');
    }

    // 6. 访问仓库页面
    console.log('📚 正在获取仓库列表...');
    let reposPage = '';

    if (username) {
      reposPage = `https://github.com/${username}?tab=repositories`;
    } else {
      reposPage = 'https://github.com/trending/repositories';
    }

    await page.goto(reposPage);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(5000);

    // 7. 提取仓库信息
    const repositories = [];

    try {
      // 尝试多种仓库选择器
      const repoSelectors = [
        'a[itemprop="name codeRepository"]',
        '.js-repo-list a',
        '[data-testid="repository-list"] a',
        '.repo-list-item a',
        'h3 a[href*="/"]'  // 通用仓库链接选择器
      ];

      for (const selector of repoSelectors) {
        try {
          const repoElements = await page.locator(selector).all();
          console.log(`使用选择器 "${selector}" 找到 ${repoElements.length} 个链接`);

          if (repoElements.length > 0) {
            for (const element of repoElements.slice(0, 20)) {
              try {
                const href = await element.getAttribute('href');
                const text = await element.textContent();

                if (href && href.includes('/') &&
                    !href.includes('settings') &&
                    !href.includes('new') &&
                    !href.includes('login') &&
                    !href.includes('signup')) {

                  const repoName = text ? text.trim() : href.split('/').pop();
                  if (repoName && repoName.length > 1 && !repoName.includes('/')) {
                    repositories.push({
                      name: repoName,
                      url: `https://github.com${href}`,
                      fullName: href.replace(/^\//, '')
                    });
                  }
                }
              } catch (e) {
                continue;
              }
            }

            if (repositories.length > 0) {
              console.log(`✅ 使用选择器 "${selector}" 成功获取 ${repositories.length} 个仓库`);
              break;
            }
          }
        } catch (e) {
          continue;
        }
      }

    } catch (e) {
      console.error('提取仓库信息失败:', e.message);
    }

    // 8. 输出结果
    console.log('\n📋 GitHub仓库列表：');
    console.log('=' .repeat(50));

    if (repositories.length > 0) {
      repositories.forEach((repo, index) => {
        console.log(`${index + 1}. ${repo.name}`);
        console.log(`   🏷️  完整名称: ${repo.fullName}`);
        console.log(`   🔗 链接: ${repo.url}`);
        console.log('');
      });
      console.log(`📊 总计: ${repositories.length} 个仓库`);
    } else {
      console.log('❌ 未能获取到仓库信息');

      // 输出调试信息
      const pageTitle = await page.title();
      const currentUrl = page.url();
      console.log(`\n🔍 调试信息:`);
      console.log(`页面标题: ${pageTitle}`);
      console.log(`当前URL: ${currentUrl}`);
    }

    console.log('\n⏱️ 5秒后自动关闭...');
    await page.waitForTimeout(5000);

    // 9. 关闭浏览器
    await context.close();
    console.log('✅ 会话已保存');

  } catch (error) {
    console.error('❌ 执行失败:', error.message);
    process.exit(1);
  }
})();