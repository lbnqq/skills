// run-github-repos-wrapper.js - GitHub技能包装器
import { runGitHubSkill } from './github-skill.js';

console.log('🚀 正在启动GitHub技能包装器...');

(async () => {
  try {
    console.log('📍 开始执行GitHub技能...');

    // 运行GitHub技能获取仓库列表
    await runGitHubSkill('repos', { limit: 20 });

    console.log('\n✅ GitHub技能执行完成！');

  } catch (error) {
    console.error('❌ 错误:', error.message);
    console.error('🔍 详细信息:', error);
  }
})();