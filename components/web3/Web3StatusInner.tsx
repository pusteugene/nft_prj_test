import React, { useEffect, useMemo } from 'react';
import ReactGA from 'react-ga4';
import { useAccount, useBalance, useNetwork } from 'wagmi';
import { formatUnits } from 'viem';
import classNames from 'classnames';
import { useRecoilValue, useSetRecoilState } from 'recoil';
import Jazzicon, { jsNumberForAddress } from 'react-jazzicon';
import { shortenAddress } from '@/utils';
import { isBABTHolderAtom } from '@/store/web3/state';
import { useBABTBalanceOf } from '@/hooks/useContract';
import { gamerEmailInfoAtom } from '@/store/gamer/state';
import Popover from '../popover';
import { useLogoutCallback } from '@/hooks/user';

function Web3StatusInner() {
  const { address, connector } = useAccount();
  const { chain } = useNetwork();
  const { data: balance } = useBABTBalanceOf({ address });
  const { data: nativeBalance, isLoading: isBalanceLoading, error: balanceError, refetch: refetchBalance } = useBalance({
    address,
    chainId: chain?.id,
    enabled: !!address && !!chain?.id,
    // Retry configuration for better reliability
    retry: 2,
    retryDelay: 1000,
  });
  const gamerEmailInfo = useRecoilValue(gamerEmailInfoAtom);
  const setIsBABTHolder = useSetRecoilState(isBABTHolderAtom);
  const isBABTHolder = useMemo(() => !!(balance && balance.toString() !== '0'), [balance]);
  const logout = useLogoutCallback();

  // Format native token balance to 4 decimal places
  // Always show balance, even if 0 or if there's an error (show 0.0000)
  const formattedBalance = useMemo(() => {
    // If there's an error or balance not loaded, show 0
    if (balanceError || !nativeBalance || nativeBalance.value === undefined || nativeBalance.value === null) {
      return '0.0000';
    }
    try {
      const balanceFormatted = formatUnits(nativeBalance.value, nativeBalance.decimals || 18);
      const balanceNumber = parseFloat(balanceFormatted);
      if (isNaN(balanceNumber)) return '0.0000';
      return balanceNumber.toFixed(4);
    } catch (error) {
      // If formatting fails, show 0
      return '0.0000';
    }
  }, [nativeBalance, balanceError]);

  // Get native token symbol based on chain
  const nativeTokenSymbol = useMemo(() => {
    if (!chain?.id) return nativeBalance?.symbol || 'ETH';
    // Chain IDs: mainnet=1, bsc=56, polygon=137, linea=59144
    if (chain.id === 1) return 'ETH';
    if (chain.id === 56 || chain.id === 97) return 'BNB'; // BSC mainnet and testnet
    if (chain.id === 137) return 'MATIC';
    if (chain.id === 59144 || chain.id === 59140) return 'ETH'; // Linea mainnet and testnet
    return nativeBalance?.symbol || 'ETH';
  }, [chain?.id, nativeBalance?.symbol]);

  useEffect(() => {
    if (!address) return;
    if (isBABTHolder) {
      ReactGA.event({ action: 'BABT', category: 'Show', label: address });
    }
    setIsBABTHolder(isBABTHolder);
  }, [isBABTHolder, setIsBABTHolder, address]);

  if (address) {
    return (
      <Popover
        placement="bottom-end"
        className="z-40 border-none bg-transparent"
        render={() => (
          <div className="flex items-start gap-3">
            <div className="backdrop-box flex flex-col gap-3 rounded-lg p-3">
              <p>{gamerEmailInfo.email}</p>
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium">
                  {formattedBalance} {nativeTokenSymbol}
                </p>
              </div>
              <div
                className="flex-center cursor-pointer rounded-lg p-2.5 hover:bg-white/[0.12] hover:backdrop-blur-lg"
                onClick={logout}
              >
                <img className="h-5 w-5" src="/svg/logout.svg" alt="" />
                Disconnect
              </div>
            </div>
            {connector?.id === 'particleAuth' && (
              <div className="backdrop-box rounded-2xl p-3">
                <iframe
                  className="z-40 h-[37.5rem] w-[min(370px,90vw)] rounded-xl"
                  src="https://wallet.particle.network/"
                  allow="camera"
                />
              </div>
            )}
          </div>
        )}
      >
        <div
          className={classNames(
            'flex h-10 cursor-pointer items-center gap-2 pl-3 pr-1.5 text-sm font-medium',
            isBABTHolder && 'overflow-hidden rounded-full bg-gradient-babt',
          )}
        >
          <div className="flex items-center gap-2">
            <p className={classNames(isBABTHolder && 'font-medium text-black')}>{shortenAddress(address)}</p>
            <p className={classNames('text-xs opacity-75 whitespace-nowrap', isBABTHolder && 'text-black/70')}>
              {formattedBalance} {nativeTokenSymbol}
            </p>
          </div>
          <div className="ml-3 h-6.5 w-6.5 overflow-hidden rounded-full border border-white bg-p12-gradient sm:hidden">
            {isBABTHolder ? (
              <img
                width={28}
                height={28}
                src="https://raw.githubusercontent.com/projecttwelve/icons/main/token/bab.jpg"
                alt="bnb"
              />
            ) : (
              <Jazzicon diameter={28} seed={jsNumberForAddress(address ?? '')} />
            )}
          </div>
        </div>
      </Popover>
    );
  }
  return null;
}

export default Web3StatusInner;
