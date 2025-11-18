# GitHub Skill 使用指南

## 概述

GitHub技能是一个专为Claude设计的Playwright持久化浏览器技能，用于自动化执行GitHub相关的操作。该技能支持自动登录检测、仓库管理、搜索等功能。

## 功能特性

### 🔐 登录管理
- **自动检测登录状态**: 使用多种方法智能检测GitHub登录状态
- **手动登录支持**: 支持等待用户手动完成登录流程
- **会话持久化**: 自动保存和复用浏览器会话

### 📚 仓库操作
- **获取个人仓库**: 获取用户拥有的所有仓库列表
- **仓库详细信息**: 获取指定仓库的详细信息（星标、Fork、语言等）
- **搜索GitHub仓库**: 按关键词和编程语言搜索仓库
- **星标仓库管理**: 获取用户星标的仓库列表

### 🌐 浏览器功能
- **可视化操作**: 使用有头浏览器，所有操作都可见
- **智能等待**: 自动等待页面加载完成
- **错误处理**: 完善的错误检测和重试机制

## 使用方法

### 1. 基本使用

#### 获取仓库列表
```bash
# 获取您的仓库列表（默认前20个）
node github-skill.js repos

# 获取指定数量的仓库
node github-skill.js repos --limit 50
```

#### 获取仓库详细信息
```bash
# 获取指定仓库的详细信息
node github-skill.js details --repo "仓库名称"
```

#### 搜索仓库
```bash
# 搜索仓库
node github-skill.js search --query "react"

# 按语言搜索
node github-skill.js search --query "machine learning" --language "python"
```

#### 获取星标仓库
```bash
# 获取您星标的仓库
node github-skill.js stars
```

### 2. 作为模块使用

```javascript
import { GitHubSkill } from './github-skill.js';

async function example() {
  const github = new GitHubSkill();

  try {
    // 初始化
    await github.initialize();

    // 检查登录状态
    if (!await github.checkLoginStatus()) {
      await github.waitForManualLogin();
    }

    // 获取仓库列表
    const repos = await github.getRepositories(10);
    console.log(repos);

    // 获取仓库详情
    const details = await github.getRepositoryDetails('仓库名称');
    console.log(details);

    // 搜索仓库
    const searchResults = await github.searchRepositories('react', 'javascript');
    console.log(searchResults);

  } finally {
    // 关闭技能
    await github.close();
  }
}

example();
```

## 配置文件

技能配置存储在 `config.json` 文件中：

```json
{
  "sites": {
    "github": {
      "url": "https://github.com",
      "loginSelector": "button[aria-label=\"View profile and more\"]",
      "logoutSelector": "button[aria-label=\"Sign out\"]",
      "usernameSelectors": [
        "button[aria-label=\"View profile and more\"]",
        "[data-test-selector=\"profile-dropdown\"]",
        ".Header-link--profile",
        "meta[name=\"user-login\"]"
      ],
      "repoSelectors": [
        "a[itemprop=\"name codeRepository\"]",
        ".js-repo-list a",
        "[data-testid=\"repository-list\"] a",
        ".repo-list-item a"
      ],
      "endpoints": {
        "repositories": "/{username}?tab=repositories",
        "settings": "/settings/repositories",
        "profile": "/{username}",
        "stars": "/{username}?tab=stars",
        "following": "/{username}?tab=following",
        "followers": "/{username}?tab=followers"
      }
    }
  }
}
```

## 首次使用设置

### 1. 安装依赖
```bash
npm install
```

### 2. 安装浏览器
```bash
npm run install-browsers
```

### 3. 配置技能路径
确保技能位于正确的Claude技能目录中：
```
~/.claude/skills/playwright-persistent-browser/
```

## 使用示例

### 示例1: 检查并获取GitHub仓库
```
请帮我使用GitHub技能，检查登录状态，如果需要登录请等待我手动登录，然后获取我的仓库列表
```

### 示例2: 搜索特定技术的仓库
```
使用GitHub技能搜索React相关的JavaScript仓库
```

### 示例3: 获取仓库详细信息
```
使用GitHub技能获取"react"仓库的详细信息
```

## 命令行参数

| 参数 | 描述 | 示例 |
|------|------|------|
| `action` | 操作类型 | `repos`, `details`, `search`, `stars` |
| `--query` | 搜索关键词 | `--query "react"` |
| `--language` | 编程语言 | `--language "python"` |
| `--repo` | 仓库名称 | `--repo "仓库名"` |
| `--limit` | 结果数量限制 | `--limit 50` |

## 错误处理

### 常见问题

1. **浏览器启动失败**
   ```bash
   npm run install-browsers
   ```

2. **会话被锁定**
   - 检查是否有其他进程在使用技能
   - 重启系统或手动删除会话目录

3. **登录状态检测失败**
   - 技能会尝试多种检测方法
   - 可以手动等待登录完成

4. **仓库信息获取失败**
   - 检查网络连接
   - 确认仓库存在且可访问

## 安全注意事项

1. **会话数据**: 会话包含敏感信息（Cookie、Token等）
2. **不要共享**: 不要在公共环境中共享会话目录
3. **定期清理**: 定期清理过期的会话数据
4. **隐私保护**: 注意保护个人隐私信息

## 技术架构

- **核心**: Playwright持久化浏览器
- **语言**: ES6 JavaScript
- **配置**: JSON配置文件
- **会话**: 自动保存到用户目录

## 扩展功能

技能支持扩展以下功能：
- 创建新仓库
- 管理Issues和Pull Requests
- 仓库设置管理
- 关注/取消关注用户
- 更多GitHub API操作

## 最佳实践

1. **明确目标**: 清楚说明要执行的具体操作
2. **分步执行**: 复杂任务分解为多个小步骤
3. **验证结果**: 关键操作后验证是否成功
4. **错误处理**: 预见可能的网络异常和登录问题