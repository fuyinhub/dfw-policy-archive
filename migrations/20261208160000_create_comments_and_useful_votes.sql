-- DFW 华人商家政策速递：匿名留言 + “这个有用”
--
-- 约定（AWS Amplify Gen 3 官方文档）：
--   * 文件名 = 14 位 UTC 时间戳_说明.sql；部署时按文件名顺序各在一个事务里执行一次。
--   * 正常应由 `aws amplifygen3 local migration create --description "create comments and useful votes"`
--     生成空文件后再写 SQL；本文件的时间戳写在所有已应用迁移之后。
--   * 已应用的文件绝不能再改，改表要新写一个迁移；否则部署会报 checksum_mismatch。
--   * 表放在 public schema，Data API 只服务 public schema 的表。
--   * 每个建表迁移都要有：grant + 打开 RLS + RLS 策略；否则 Data API 不返回数据。

-- 留言：匿名，不收集姓名/联系方式；新留言默认 pending，审核通过后才公开。
create table public.comments (
  id bigint generated always as identity primary key,
  issue_number integer not null,
  body text not null check (char_length(body) between 1 and 500),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);
create index comments_issue_idx on public.comments (issue_number, created_at desc);
alter table public.comments enable row level security;

-- “这个有用”投票：只记哪一期被点了，不记是谁点的。
create table public.useful_votes (
  id bigint generated always as identity primary key,
  issue_number integer not null,
  created_at timestamptz not null default now()
);
create index useful_votes_issue_idx on public.useful_votes (issue_number);
alter table public.useful_votes enable row level security;

-- 匿名访问走 publishable key 对应的 anon 角色（读者不登录）。
-- 先收回默认权限，再按最小权限放开。
revoke all on public.comments from anon;
revoke all on public.useful_votes from anon;

-- 留言：任何人可提交，但新留言只能是 pending（写 approved 会被策略拦下）；
-- 只有 status = 'approved' 的留言可读；anon 没有 UPDATE/DELETE，
-- 所以留言提交后不能改、不能删，也不能自己给自己通过。
grant select, insert on public.comments to anon;
create policy "comments_select_approved" on public.comments for select
  to anon using (status = 'approved');
create policy "comments_insert_pending" on public.comments for insert
  to anon with check (status = 'pending');

-- 投票：只插不改；计数可读（前端显示的数字只来自接口返回的真实行数）。
grant select, insert on public.useful_votes to anon;
create policy "useful_votes_select" on public.useful_votes for select
  to anon using (true);
create policy "useful_votes_insert" on public.useful_votes for insert
  to anon with check (true);

-- 审核留言不在 Data API 里做：anon 没有 UPDATE 权限。
-- 审核时在有 AWS 凭证的电脑上直连数据库执行，例如：
--   update public.comments set status = 'approved' where id = 12;
--   update public.comments set status = 'rejected' where id = 13;
-- 详见 README-deploy.md。
