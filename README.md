# 家庭助手 V1.0

私人家庭 PWA，中文界面。项目不包含实际家庭数据、密码或管理员密钥。

## 部署
1. 在新 Supabase 项目执行 supabase/init.sql 一次（已运行则不要重复）。
2. Authentication → URL Configuration，将 Site URL 及 Redirect URLs 设置为 https://wenhanluo1127-bot.github.io/baby-tracker/ 。
3. GitHub Settings → Pages → Deploy from a branch → main / (root) → Save。
4. 在 Safari 打开上述网址，注册自己的账号，验证邮件，创建家庭。在设置中复制邀请码给其他家庭成员；其他成员注册独立账号并选择加入家庭。
5. 先使用虚拟记录测试两台设备的同步、陌生账号无权读取其他家庭及跨午夜睡眠，再录入真实数据。
6. Safari 分享 → 添加到主屏幕。

## 注意
本版本支持本机缓存、离线待同步队列、乐观版本检查和实时更新；离线数据未同步前可能因清除网页数据而丢失。缓存是本机浏览器存储，不是额外加密保险库。退出登录清除当前家庭缓存。发生冲突时需要在设置中人工处理。成长记录为文字记录，尚无 WHO 曲线。免费服务可能暂停或限制项目。建议定期导出 JSON/CSV。

## V1.1
先执行 supabase/upgrade_v11.sql，再使用新版功能。现有记录保留。日历为共享日程列表；重复待办支持每天及每周一重置；维生素 D 按柏林日期限制每日一条。

## V1.2.0
执行 supabase/upgrade_v120.sql 一次。照片私有存储，先用测试照片验证家庭访问隔离。原图可能保留 EXIF/GPS；高清模式重新编码。照片日期默认为上传时间，可编辑。ZIP 归档不删除照片。每月预览最多自动加载60张，其他可点击查看；归档单次限制150MB。

V1.2.3: run supabase/upgrade_v123.sql for calendar end dates. WHO girls simplified monthly reference charts 0–12 months; presets local per account/device.

V1.3.0 push: run upgrade_v130.sql. Deploy family-push Edge Function with JWT verification disabled and set PUSH_CRON_SECRET, PUSH_CONTACT_EMAIL, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY as server secrets. Schedule authenticated POST with x-cron-secret every minute using Supabase Cron/Vault. Never commit private keys. Apple endpoints only. Test before enabling real reminders.
