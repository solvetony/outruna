import { l, u, W as We, P, A, a as u$1, t, i } from './index-F32HrJLe.js';
import { G } from './ConnectWalletView-BLywHxyt-D92Uow_2.js';
import './QrCode-cA9rnMIN-B7DMimW6.js';
import './ModalFooter-BldNwiHO-C6RPkjkn.js';
import './CopyableText-CQapvaMr-DPwrCB05.js';
import './check-BP5-AI2L.js';
import './createLucideIcon-BwtSwuPp.js';
import './copy-B2CfE6aw.js';
import './Link-BdDilT2T-Bd64k6dc.js';
import './EmailInputForm-Cqo1mda8-DOUDeWXE.js';
import './ErrorMessage-D8VaAP5m-D-1ZXW0e.js';
import './useI18n-DJGbXMkU-BsfuAlIq.js';
import './WalletCards-DH1rqayz-q7Y4i_En.js';
import './styles-DVyDvTdj-Sd3DJaDr.js';
import './Screen-Dtn4lspb-CpIcXkLH.js';
import './index-CWARkn2w-CTmWdsMD.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{closePrivyModal:s}=l(),{data:c,navigate:p}=u(),d=We(),u$2=P(),C=c?.externalConnectWallet?.description,j=A(c?.externalConnectWallet?.walletList??d.appearance.walletList),E=A(c?.externalConnectWallet?.walletChainType??d.appearance.walletChainType);return u$1(G,{walletList:j.current,walletChainType:E.current,preSelectedWalletId:c?.externalConnectWallet?.preSelectedWalletId,hideHeader:c?.externalConnectWallet?.hideHeader,onBack:c?.funding?()=>p("FundingMethodSelectionScreen"):void 0,onClose:()=>{u$2("connectWallet","onError",i.GENERIC_CONNECT_WALLET_ERROR),s();},onConnect:({connector:e,wallet:t})=>{u$2("connectWallet","onSuccess",{wallet:t});let o=c?.externalConnectWallet?.onCompleteNavigateTo;o?p(o({address:t.address,walletClientType:e?.walletClientType,walletChainType:e?.chainType})):s();},onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),u$2("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),u$2("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},customDescription:C,app:d,connectOnly:true})},isUnauthenticatedScreem:true};

export { s as ConnectOnlyLandingScreen, s as default };
