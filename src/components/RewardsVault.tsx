import { useState } from 'react';
import { CheckCircle2, Coins, Gift, Plus, Trash2 } from 'lucide-react';
import type { AppState, RewardItem } from '../types/neet';

interface RewardsVaultProps {
  state: AppState;
  onRedeemReward: (rewardId: string) => void;
  onAddReward: (item: Omit<RewardItem, 'id'>) => void;
  onDeleteReward: (rewardId: string) => void;
}

const CATEGORIES: RewardItem['category'][] = ['Break', 'Treat', 'Leisure', 'Milestone'];

export function RewardsVault({
  state,
  onRedeemReward,
  onAddReward,
  onDeleteReward,
}: RewardsVaultProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<RewardItem['category']>('Break');
  const [costCoins, setCostCoins] = useState('60');
  const [detail, setDetail] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cost = Number(costCoins);
    if (!title.trim()) {
      setFormError('Enter a reward name.');
      return;
    }
    if (Number.isNaN(cost) || cost < 10 || cost > 5000) {
      setFormError('Set a coin cost between 10 and 5,000.');
      return;
    }
    setFormError(null);
    onAddReward({
      title: title.trim(),
      category,
      costCoins: Math.round(cost),
      durationOrDetail: detail.trim() || 'Custom guilt-free reward',
    });
    setTitle('');
    setDetail('');
    setCostCoins('60');
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-col justify-between gap-4 border-b-[1.5px] border-[#111113] pb-5 sm:flex-row sm:items-end dark:border-zinc-700">
        <div>
          <span className="ed-label">Earned Dopamine Exchange</span>
          <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-[-0.04em] text-[#111113] uppercase sm:text-4xl dark:text-[#F8F7F4]">
            Rewards Vault
          </h1>
          <p className="mt-1.5 text-xs text-[#45454C] dark:text-zinc-400">
            Convert study effort into earned Pulse Coins and unlock guilt-free dopamine breaks.
          </p>
        </div>

        <div className="ed-card-inverted flex items-center gap-4 px-6 py-4">
          <Coins className="h-5 w-5 text-[#FF3E00]" aria-hidden="true" />
          <div>
            <div className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-[#A1A1AA]">
              Available Balance
            </div>
            <div
              data-testid="vault-coin-balance"
              className="font-display text-2xl font-extrabold tabular-nums text-[#F8F7F4]"
            >
              {state.coins} Coins
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
        {/* Left: Redeemable Rewards Grid */}
        <section className="lg:col-span-8">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {state.rewards.map((reward) => {
              const affordable = state.coins >= reward.costCoins;
              const missing = reward.costCoins - state.coins;
              return (
                <div
                  key={reward.id}
                  className="ed-card flex flex-col justify-between p-6"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#5C5C63] dark:text-zinc-400">
                      <span className="uppercase tracking-[0.06em]">
                        {reward.category} · {reward.durationOrDetail}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteReward(reward.id)}
                        aria-label={`Remove reward ${reward.title}`}
                        className="ed-btn p-1 text-[#5C5C63] hover:border-[#FF3E00] hover:bg-[#FF3E00] hover:text-white dark:text-zinc-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <h2 className="mt-3 font-display text-xl font-extrabold leading-tight tracking-tight text-[#111113] uppercase dark:text-[#F8F7F4]">
                      {reward.title}
                    </h2>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-[#111113]/20 pt-4 dark:border-zinc-700">
                    <span className="font-mono text-sm font-bold tabular-nums text-[#FF3E00]">
                      {reward.costCoins} COINS
                    </span>
                    <button
                      type="button"
                      disabled={!affordable}
                      onClick={() => onRedeemReward(reward.id)}
                      className={`px-4 py-2 text-xs whitespace-nowrap shrink-0 ${
                        affordable
                          ? 'ed-btn-primary'
                          : 'cursor-not-allowed border-[1.5px] border-[#111113]/25 font-mono font-bold uppercase text-[#8A8A92] dark:border-zinc-700 dark:text-zinc-500'
                      }`}
                    >
                      {affordable ? 'Redeem Now' : `Need ${missing} more`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Create Custom Reward + Redemption History */}
        <div className="space-y-7 lg:col-span-4">
          <section className="ed-card p-6">
            <h2 className="ed-label">Add Personal Reward</h2>
            <p className="mt-1.5 font-mono text-xs text-[#5C5C63] dark:text-zinc-400">
              Tie your favorite breaks or treats to earned coins.
            </p>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="reward-title" className="ed-label block">
                  Reward Title
                </label>
                <input
                  id="reward-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Iced Coffee + 20m Walk"
                  className="mt-1.5 w-full border-[1.5px] border-[#111113] bg-transparent px-3 py-2 font-mono text-xs text-[#111113] placeholder:text-[#7A7A82] focus:border-[#FF3E00] focus:outline-none dark:border-zinc-600 dark:text-[#F8F7F4]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="reward-category" className="ed-label block">
                    Category
                  </label>
                  <select
                    id="reward-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as RewardItem['category'])}
                    className="mt-1.5 w-full border-[1.5px] border-[#111113] bg-[#F8F7F4] px-3 py-2 font-mono text-xs text-[#111113] focus:border-[#FF3E00] focus:outline-none dark:border-zinc-600 dark:bg-[#18181B] dark:text-[#F8F7F4]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="reward-cost" className="ed-label block">
                    Coin Cost
                  </label>
                  <input
                    id="reward-cost"
                    type="number"
                    min={10}
                    max={5000}
                    value={costCoins}
                    onChange={(e) => setCostCoins(e.target.value)}
                    className="mt-1.5 w-full border-[1.5px] border-[#111113] bg-transparent px-3 py-2 font-mono text-xs font-bold tabular-nums text-[#111113] focus:border-[#FF3E00] focus:outline-none dark:border-zinc-600 dark:text-[#F8F7F4]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reward-detail" className="ed-label block">
                  Short Detail
                </label>
                <input
                  id="reward-detail"
                  type="text"
                  value={detail}
                  onChange={(e) => setDetail(e.target.value)}
                  placeholder="e.g., 20 mins screen-free break"
                  className="mt-1.5 w-full border-[1.5px] border-[#111113] bg-transparent px-3 py-2 font-mono text-xs text-[#111113] placeholder:text-[#7A7A82] focus:border-[#FF3E00] focus:outline-none dark:border-zinc-600 dark:text-[#F8F7F4]"
                />
              </div>

              {formError && (
                <p role="alert" className="font-mono text-xs font-bold text-[#FF3E00]">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                className="ed-btn-primary inline-flex w-full items-center justify-center gap-1.5 px-4 py-2.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Reward
              </button>
            </form>
          </section>

          <section className="ed-card">
            <div className="border-b-[1.5px] border-[#111113] px-6 py-4 dark:border-zinc-700">
              <h2 className="ed-label">Redemption History</h2>
            </div>

            {state.redemptions.length === 0 ? (
              <div className="px-6 py-8 text-center">
                <Gift className="mx-auto h-5 w-5 text-[#5C5C63]" aria-hidden="true" />
                <p className="mt-2 font-mono text-xs text-[#5C5C63] dark:text-zinc-400">
                  No rewards redeemed yet. Earn coins by studying!
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#111113]/15 dark:divide-zinc-800">
                {state.redemptions.slice(0, 6).map((red) => (
                  <div key={red.id} className="flex items-center justify-between gap-3 px-6 py-3.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-[#111113] dark:text-[#F8F7F4]">
                        <CheckCircle2
                          className="h-3.5 w-3.5 shrink-0 text-[#FF3E00]"
                          aria-hidden="true"
                        />
                        <span className="truncate">{red.rewardTitle}</span>
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-[#5C5C63] dark:text-zinc-400">
                        {red.redeemedAt}
                      </div>
                    </div>
                    <span className="font-mono text-xs font-bold tabular-nums text-[#5C5C63] dark:text-zinc-400 shrink-0">
                      -{red.costCoins}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
