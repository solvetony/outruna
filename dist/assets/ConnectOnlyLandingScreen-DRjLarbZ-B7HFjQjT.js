import { l, u, W as We, P, A, a as u$1, t, i } from './index-DHh91Ja1.js';
import { G } from './ConnectWalletView-BLywHxyt-DmvvR-Lv.js';
import './QrCode-cA9rnMIN-fOPLO_zU.js';
import './ModalFooter-BldNwiHO-B0YGkMj-.js';
import './CopyableText-CQapvaMr-BpCqU_8o.js';
import './check-Bo2QnwJp.js';
import './createLucideIcon-BCTwobYe.js';
import './copy-DxNkYCw1.js';
import './Link-BdDilT2T-D0D9l1rA.js';
import './EmailInputForm-Cqo1mda8-DDQc8t0s.js';
import './ErrorMessage-D8VaAP5m-kZt2DZ3w.js';
import './useI18n-DJGbXMkU-r0nK2gCK.js';
import './WalletCards-DH1rqayz-T_16Kyu2.js';
import './styles-DVyDvTdj-CVBhT3He.js';
import './Screen-Dtn4lspb-DnUCdR4K.js';
import './index-CWARkn2w-D8Et647F.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{closePrivyModal:s}=l(),{data:c,navigate:p}=u(),d=We(),u$2=P(),C=c?.externalConnectWallet?.description,j=A(c?.externalConnectWallet?.walletList??d.appearance.walletList),E=A(c?.externalConnectWallet?.walletChainType??d.appearance.walletChainType);return u$1(G,{walletList:j.current,walletChainType:E.current,preSelectedWalletId:c?.externalConnectWallet?.preSelectedWalletId,hideHeader:c?.externalConnectWallet?.hideHeader,onBack:c?.funding?()=>p("FundingMethodSelectionScreen"):void 0,onClose:()=>{u$2("connectWallet","onError",i.GENERIC_CONNECT_WALLET_ERROR),s();},onConnect:({connector:e,wallet:t})=>{u$2("connectWallet","onSuccess",{wallet:t});let o=c?.externalConnectWallet?.onCompleteNavigateTo;o?p(o({address:t.address,walletClientType:e?.walletClientType,walletChainType:e?.chainType})):s();},onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),u$2("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),u$2("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},customDescription:C,app:d,connectOnly:true})},isUnauthenticatedScreem:true};

export { s as ConnectOnlyLandingScreen, s as default };
