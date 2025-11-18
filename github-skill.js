// github-skill.js - GitHub专用技能脚本
import { launchMyDefaultBrowser } from './my-launcher.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 读取配置文件
const config = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'));

/**
 * GitHub技能类 - 封装所有GitHub相关操作
 */
class GitHubSkill {
  constructor() {
    this.context = null;
    this.page = null;
    this.username = '';
    this.isLoggedIn = false;
  }

  /**
   * 初始化GitHub技能
   */
  async initialize() {
    console.log('🚀 正在初始化GitHub技能...');

    this.context = await launchMyDefaultBrowser();
    this.page = await this.context.newPage();

    await this.page.goto(config.sites.github.url);
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(3000);

    console.log('✅ GitHub技能初始化完成');
  }

  /**
   * 检测GitHub登录状态
   */
  async checkLoginStatus() {
    console.log('🔍 正在检测GitHub登录状态...');

    const loginSelectors = config.sites.github.usernameSelectors;

    for (const selector of loginSelectors) {
      try {
        const element = await this.page.locator(selector).first();
        if (await element.isVisible({ timeout: 2000 })) {
          console.log(`✅ 检测到登录状态 (${selector})`);
          this.isLoggedIn = true;
          return true;
        }
      } catch (e) {
        continue;
      }
    }

    console.log('❌ 未检测到登录状态');
    return false;
  }

  /**
   * 获取GitHub用户名
   */
  async getUsername() {
    if (!this.isLoggedIn) {
      console.log('❌ 请先登录GitHub');
      return null;
    }

    console.log('👤 正在获取GitHub用户名...');

    for (const selector of config.sites.github.usernameSelectors) {
      try {
        const element = await this.page.locator(selector).first();
        if (await element.isVisible({ timeout: 1000 })) {
          if (selector === 'meta[name="user-login"]') {
            this.username = await element.getAttribute('content');
          } else {
            const href = await element.getAttribute('href');
            this.username = href ? href.replace('/', '') : '';
          }

          if (this.username) {
            console.log(`✅ 获取到用户名: ${this.username}`);
            return this.username;
          }
        }
      } catch (e) {
        continue;
      }
    }

    console.log('❌ 无法获取用户名');
    return null;
  }

  /**
   * 等待用户手动登录
   */
  async waitForManualLogin() {
    console.log('⏳ 等待用户手动登录GitHub...');
    console.log('>>> 请在浏览器中完成登录流程');

    await this.page.pause();

    // 检查是否登录成功
    if (await this.checkLoginStatus()) {
      this.username = await this.getUsername();
      console.log('🎉 登录成功！');
      return true;
    } else {
      console.log('❌ 登录失败或超时');
      return false;
    }
  }

  /**
   * 获取用户仓库列表
   */
  async getRepositories(limit = 20) {
    if (!this.isLoggedIn) {
      console.log('❌ 请先登录GitHub');
      return [];
    }

    console.log('📚 正在获取仓库列表...');

    const reposUrl = config.sites.github.endpoints.repositories.replace('{username}', this.username);
    await this.page.goto(`https://github.com${reposUrl}`);
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(3000);

    const repositories = [];

    for (const selector of config.sites.github.repoSelectors) {
      try {
        const repoElements = await this.page.locator(selector).all();
        if (repoElements.length > 0) {
          console.log(`使用选择器 "${selector}" 找到 ${repoElements.length} 个仓库链接`);

          for (const element of repoElements.slice(0, limit)) {
            try {
              const href = await element.getAttribute('href');
              const text = await element.textContent();

              if (href && href.includes('/') && !href.includes('settings') && !href.includes('new')) {
                const repoName = text ? text.trim() : href.split('/').pop();
                if (repoName && repoName.length > 0) {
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

          if (repositories.length > 0) break;
        }
      } catch (e) {
        continue;
      }
    }

    console.log(`✅ 找到 ${repositories.length} 个仓库`);
    return repositories;
  }

  /**
   * 获取仓库详细信息
   */
  async getRepositoryDetails(repoName) {
    if (!this.isLoggedIn) {
      console.log('❌ 请先登录GitHub');
      return null;
    }

    console.log(`🔍 正在获取仓库 "${repoName}" 的详细信息...`);

    const repoUrl = `https://github.com/${this.username}/${repoName}`;
    await this.page.goto(repoUrl);
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(3000);

    try {
      const details = {
        name: repoName,
        url: repoUrl,
        fullName: `${this.username}/${repoName}`,
        description: '',
        stars: 0,
        forks: 0,
        language: '',
        lastUpdated: ''
      };

      // 获取描述
      try {
        const descriptionElement = await this.page.locator('p.f4.mb-3').first();
        if (await descriptionElement.isVisible()) {
          details.description = await descriptionElement.textContent();
        }
      } catch (e) {}

      // 获取星标和fork数量
      try {
        const starsElement = await this.page.locator('[aria-label="star this repository"]').first();
        const starsText = await starsElement.textContent();
        details.stars = parseInt(starsText.replace(/[^0-9]/g, '')) || 0;
      } catch (e) {}

      try {
        const forksElement = await this.page.locator('[aria-label="fork this repository"]').first();
        const forksText = await forksElement.textContent();
        details.forks = parseInt(forksText.replace(/[^0-9]/g, '')) || 0;
      } catch (e) {}

      // 获取主要编程语言
      try {
        const languageElement = await this.page.locator('span[itemprop="programmingLanguage"]').first();
        if (await languageElement.isVisible()) {
          details.language = await languageElement.textContent();
        }
      } catch (e) {}

      console.log('✅ 仓库详细信息获取完成');
      return details;
    } catch (error) {
      console.error('❌ 获取仓库详细信息失败:', error.message);
      return null;
    }
  }

  /**
   * 搜索GitHub仓库
   */
  async searchRepositories(query, language = '') {
    console.log(`🔍 正在搜索GitHub仓库: "${query}" ${language ? `(${language})` : ''}`);

    let searchUrl = `https://github.com/search?q=${encodeURIComponent(query)}`;
    if (language) {
      searchUrl += `+language:${encodeURIComponent(language)}`;
    }
    searchUrl += '&type=repositories';

    await this.page.goto(searchUrl);
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(3000);

    const repositories = [];

    try {
      const repoElements = await this.page.locator('.repo-list-item a').all();
      console.log(`找到 ${repoElements.length} 个搜索结果`);

      for (const element of repoElements.slice(0, 10)) {
        try {
          const href = await element.getAttribute('href');
          const text = await element.textContent();

          if (href && href.includes('/')) {
            repositories.push({
              name: text ? text.trim() : href.split('/').pop(),
              url: `https://github.com${href}`,
              fullName: href.replace(/^\//, '')
            });
          }
        } catch (e) {
          continue;
        }
      }

      console.log(`✅ 搜索完成，找到 ${repositories.length} 个仓库`);
      return repositories;
    } catch (error) {
      console.error('❌ 搜索仓库失败:', error.message);
      return [];
    }
  }

  /**
   * 访问用户的Stars页面
   */
  async getStarredRepositories() {
    if (!this.isLoggedIn) {
      console.log('❌ 请先登录GitHub');
      return [];
    }

    console.log('⭐ 正在获取您星标的仓库...');

    const starsUrl = config.sites.github.endpoints.stars.replace('{username}', this.username);
    await this.page.goto(`https://github.com${starsUrl}`);
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(3000);

    const repositories = [];

    try {
      const repoElements = await this.page.locator('.js-repo-list a').all();

      for (const element of repoElements.slice(0, 20)) {
        try {
          const href = await element.getAttribute('href');
          const text = await element.textContent();

          if (href && href.includes('/')) {
            repositories.push({
              name: text ? text.trim() : href.split('/').pop(),
              url: `https://github.com${href}`,
              fullName: href.replace(/^\//, '')
            });
          }
        } catch (e) {
          continue;
        }
      }

      console.log(`✅ 找到 ${repositories.length} 个星标仓库`);
      return repositories;
    } catch (error) {
      console.error('❌ 获取星标仓库失败:', error.message);
      return [];
    }
  }

  /**
   * 关闭技能并保存会话
   */
  async close() {
    console.log('🔄 正在关闭GitHub技能...');

    if (this.context) {
      await this.context.close();
      console.log('✅ 会话已保存');
    }
  }
}

/**
 * 主要执行函数 - GitHub技能入口
 */
async function runGitHubSkill(action = 'repos', options = {}) {
  const githubSkill = new GitHubSkill();

  try {
    await githubSkill.initialize();

    // 检查登录状态
    if (!await githubSkill.checkLoginStatus()) {
      console.log('🔐 需要登录GitHub');
      if (!await githubSkill.waitForManualLogin()) {
        console.log('❌ 登录失败，退出技能');
        return;
      }
    } else {
      githubSkill.username = await githubSkill.getUsername();
    }

    // 执行不同的操作
    switch (action) {
      case 'repos':
        const repos = await githubSkill.getRepositories(options.limit || 20);
        console.log('\n📋 您的仓库列表：');
        console.log('=====================================');
        repos.forEach((repo, index) => {
          console.log(`${index + 1}. ${repo.name}`);
          console.log(`   完整名称: ${repo.fullName}`);
          console.log(`   链接: ${repo.url}`);
          console.log('');
        });
        break;

      case 'details':
        if (!options.repoName) {
          console.log('❌ 请指定仓库名称');
          return;
        }
        const details = await githubSkill.getRepositoryDetails(options.repoName);
        if (details) {
          console.log('\n📊 仓库详细信息：');
          console.log('=====================================');
          console.log(`名称: ${details.name}`);
          console.log(`完整名称: ${details.fullName}`);
          console.log(`描述: ${details.description}`);
          console.log(`星标: ${details.stars}`);
          console.log(`Fork: ${details.forks}`);
          console.log(`主要语言: ${details.language}`);
          console.log(`链接: ${details.url}`);
        }
        break;

      case 'search':
        if (!options.query) {
          console.log('❌ 请指定搜索关键词');
          return;
        }
        const searchResults = await githubSkill.searchRepositories(options.query, options.language);
        console.log('\n🔍 搜索结果：');
        console.log('=====================================');
        searchResults.forEach((repo, index) => {
          console.log(`${index + 1}. ${repo.name}`);
          console.log(`   完整名称: ${repo.fullName}`);
          console.log(`   链接: ${repo.url}`);
          console.log('');
        });
        break;

      case 'stars':
        const starredRepos = await githubSkill.getStarredRepositories();
        console.log('\n⭐ 您星标的仓库：');
        console.log('=====================================');
        starredRepos.forEach((repo, index) => {
          console.log(`${index + 1}. ${repo.name}`);
          console.log(`   完整名称: ${repo.fullName}`);
          console.log(`   链接: ${repo.url}`);
          console.log('');
        });
        break;

      default:
        console.log('❌ 未知的操作类型');
        console.log('支持的操作: repos, details, search, stars');
    }

  } catch (error) {
    console.error('❌ GitHub技能执行失败:', error.message);
  } finally {
    await githubSkill.close();
  }
}

// 导出技能类和主函数
export { GitHubSkill, runGitHubSkill };

// 如果直接运行此脚本，执行默认操作
if (import.meta.url === `file://${process.argv[1]}`) {
  const action = process.argv[2] || 'repos';
  const options = {};

  // 解析命令行参数
  if (process.argv.includes('--query')) {
    const queryIndex = process.argv.indexOf('--query') + 1;
    options.query = process.argv[queryIndex];
  }

  if (process.argv.includes('--language')) {
    const langIndex = process.argv.indexOf('--language') + 1;
    options.language = process.argv[langIndex];
  }

  if (process.argv.includes('--repo')) {
    const repoIndex = process.argv.indexOf('--repo') + 1;
    options.repoName = process.argv[repoIndex];
  }

  if (process.argv.includes('--limit')) {
    const limitIndex = process.argv.indexOf('--limit') + 1;
    options.limit = parseInt(process.argv[limitIndex]) || 20;
  }

  runGitHubSkill(action, options);
}