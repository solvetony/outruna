import { l, u, W as We, P, A, a as u$1, t, i } from './index-B0dkAU-W.js';
import { G } from './ConnectWalletView-BLywHxyt-BexztkF1.js';
import './QrCode-cA9rnMIN-D1Bh1U1f.js';
import './ModalFooter-BldNwiHO-DMxXnPwZ.js';
import './CopyableText-CQapvaMr-B43q3qFH.js';
import './check-Dy-Qta0l.js';
import './createLucideIcon-D9gtd8Gm.js';
import './copy-ChnsokDA.js';
import './Link-BdDilT2T-CB6ldBYl.js';
import './EmailInputForm-Cqo1mda8-yrUt6Qcn.js';
import './ErrorMessage-D8VaAP5m-D0a_9W2N.js';
import './useI18n-DJGbXMkU-fnsAREk8.js';
import './WalletCards-DH1rqayz-yedwNm8Q.js';
import './styles-DVyDvTdj-Bc5jRxN4.js';
import './Screen-Dtn4lspb-BwGw7nGQ.js';
import './index-CWARkn2w-DBn-a0_B.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{closePrivyModal:s}=l(),{data:c,navigate:p}=u(),d=We(),u$2=P(),C=c?.externalConnectWallet?.description,j=A(c?.externalConnectWallet?.walletList??d.appearance.walletList),E=A(c?.externalConnectWallet?.walletChainType??d.appearance.walletChainType);return u$1(G,{walletList:j.current,walletChainType:E.current,preSelectedWalletId:c?.externalConnectWallet?.preSelectedWalletId,hideHeader:c?.externalConnectWallet?.hideHeader,onBack:c?.funding?()=>p("FundingMethodSelectionScreen"):void 0,onClose:()=>{u$2("connectWallet","onError",i.GENERIC_CONNECT_WALLET_ERROR),s();},onConnect:({connector:e,wallet:t})=>{u$2("connectWallet","onSuccess",{wallet:t});let o=c?.externalConnectWallet?.onCompleteNavigateTo;o?p(o({address:t.address,walletClientType:e?.walletClientType,walletChainType:e?.chainType})):s();},onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),u$2("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),u$2("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},customDescription:C,app:d,connectOnly:true})},isUnauthenticatedScreem:true};

export { s as ConnectOnlyLandingScreen, s as default };
