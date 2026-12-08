import type { IaaAdUnitConfig } from '../../../../packages/core/src/index';

interface GlobalIaaHolder {
  __WX_IAA_CONFIG__?: IaaAdUnitConfig;
}

function readEnv(key: string): string | undefined {
  try {
    const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    const val = metaEnv?.[key]?.trim();
    return val ? val : undefined;
  } catch {
    return undefined;
  }
}

/**
 * 微信小游戏流量主 IAA 广告位统一配置表。
 *
 * 接入真实广告位步骤（任选其一）：
 * 1. 微信小游戏入口 `game.js` 挂载：`globalThis.__WX_IAA_CONFIG__ = { rewarded: {...}, banner: {...}, interstitial: {...} }`
 * 2. 或在构建环境变量（`.env`）中配置 `VITE_WX_AD_*`
 * 3. 或在运行时调用 `platform.configureAds(...)`
 *
 * 未填写 adUnitId 时，各平台适配器会自动回退为本地模拟激励弹窗，保证网页预览与开发调试零阻塞。
 */
export function resolveDefaultIaaConfig(): IaaAdUnitConfig {
  const globalCfg = (globalThis as unknown as GlobalIaaHolder).__WX_IAA_CONFIG__;

  const envDefaultRewarded = readEnv('VITE_WX_AD_REWARDED_DEFAULT');
  const envBannerDefault = readEnv('VITE_WX_AD_BANNER_DEFAULT');
  const envInterstitial = readEnv('VITE_WX_AD_INTERSTITIAL_NEXT_LEVEL');

  return {
    rewarded: {
      default: globalCfg?.rewarded?.default ?? envDefaultRewarded,
      revive: globalCfg?.rewarded?.revive ?? readEnv('VITE_WX_AD_REWARDED_REVIVE'),
      double_victory:
        globalCfg?.rewarded?.double_victory ?? readEnv('VITE_WX_AD_REWARDED_DOUBLE_VICTORY'),
      double_checkin:
        globalCfg?.rewarded?.double_checkin ?? readEnv('VITE_WX_AD_REWARDED_DOUBLE_CHECKIN'),
      prop_refill:
        globalCfg?.rewarded?.prop_refill ?? readEnv('VITE_WX_AD_REWARDED_PROP_REFILL'),
    },
    banner: {
      default: globalCfg?.banner?.default ?? envBannerDefault,
      menu_bottom: globalCfg?.banner?.menu_bottom ?? readEnv('VITE_WX_AD_BANNER_MENU'),
      level_select_bottom:
        globalCfg?.banner?.level_select_bottom ?? readEnv('VITE_WX_AD_BANNER_LEVEL_SELECT'),
      modal_bottom: globalCfg?.banner?.modal_bottom ?? readEnv('VITE_WX_AD_BANNER_MODAL'),
    },
    interstitial: {
      default: globalCfg?.interstitial?.default ?? envInterstitial,
      next_level: globalCfg?.interstitial?.next_level ?? envInterstitial,
    },
  };
}
