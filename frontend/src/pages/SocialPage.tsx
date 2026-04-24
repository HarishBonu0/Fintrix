import { useState, type FormEvent, type ReactElement } from 'react';
import { useAppDispatch, useAppSelector } from '../app/hooks.js';
import { addFriend, compareProfile, loadProfile } from '../features/social/socialSlice.js';
import { SectionHeader } from '../components/UI.js';

export const SocialPage = (): ReactElement => {
  const dispatch = useAppDispatch();
  const friends = useAppSelector((state) => state.social.friends);
  const activeProfile = useAppSelector((state) => state.social.activeProfile);
  const comparison = useAppSelector((state) => state.social.comparison);
  const [friendEmail, setFriendEmail] = useState('');
  const [selectedFriend, setSelectedFriend] = useState('');

  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    await dispatch(addFriend({ friendEmail }));
    setFriendEmail('');
  };

  return (
    <div className="space-y-6">
      <SectionHeader title="Social" subtitle="Add friends, inspect profiles, and compare key finance stats with other adventurers." />

      <form onSubmit={submit} className="rounded-3xl border border-white/10 bg-white/5 p-5">
        <div className="flex flex-col gap-3 md:flex-row">
          <input value={friendEmail} onChange={(event) => setFriendEmail(event.target.value)} placeholder="friend@example.com" className="flex-1 rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 outline-none focus:border-amber-300" />
          <button className="rounded-2xl bg-amber-400 px-5 py-3 font-semibold text-slate-950">Add friend</button>
        </div>
      </form>

      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="rounded-3xl border border-white/10 bg-white/5 p-5">
          <h2 className="text-xl font-semibold text-white">Friends</h2>
          <div className="mt-4 space-y-3">
            {friends.map((friend) => (
              <button key={friend.user_id} onClick={async () => { setSelectedFriend(friend.user_id); await dispatch(loadProfile(friend.user_id)); await dispatch(compareProfile(friend.user_id)); }} className="w-full rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-left">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-white">{friend.display_name}</div>
                    <div className="text-sm text-slate-400">Level {friend.level}</div>
                  </div>
                  <div className="text-sm text-amber-200">Net worth ${friend.net_worth}</div>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-white/5 p-5">
          <h2 className="text-xl font-semibold text-white">Profile compare</h2>
          {activeProfile ? (
            <div className="mt-4 space-y-3">
              <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
                <div className="text-sm text-slate-400">{activeProfile.display_name}</div>
                <div className="text-2xl font-semibold text-white">Level {activeProfile.level}</div>
                <div className="text-sm text-slate-300">Saving rate {activeProfile.saving_rate}%</div>
              </div>
              {comparison ? (
                <div className="grid gap-3 md:grid-cols-3">
                  {Object.entries(comparison).map(([label, value]) => (
                    <div key={label} className="rounded-2xl border border-white/10 bg-slate-950/60 p-4 text-sm text-slate-300">
                      <div className="font-semibold text-white">{label}</div>
                      <div>Self: {value.self}</div>
                      <div>Other: {value.other}</div>
                      <div>Diff: {value.diff}</div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="mt-4 text-sm text-slate-400">Select a friend to view and compare stats.</div>
          )}
          {selectedFriend ? <div className="mt-4 text-xs text-slate-500">Selected ID: {selectedFriend}</div> : null}
        </section>
      </div>
    </div>
  );
};
