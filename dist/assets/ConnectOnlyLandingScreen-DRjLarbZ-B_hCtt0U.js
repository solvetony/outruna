import { l, u, W as We, P, A, a as u$1, t, i } from './index-BDPO-n8m.js';
import { G } from './ConnectWalletView-BLywHxyt-D1FHXN6R.js';
import './QrCode-cA9rnMIN-BuMIjctf.js';
import './ModalFooter-BldNwiHO-RU3-hSc5.js';
import './CopyableText-CQapvaMr-DlSNet0d.js';
import './check-CprL-F2i.js';
import './createLucideIcon-CxPANRl-.js';
import './copy-BHrnlNdH.js';
import './Link-BdDilT2T-BLpu-7D1.js';
import './EmailInputForm-Cqo1mda8-CmT_B1Nk.js';
import './ErrorMessage-D8VaAP5m-Cc60o_GC.js';
import './useI18n-DJGbXMkU-DWbI-NuE.js';
import './WalletCards-DH1rqayz-iqQTQKIv.js';
import './styles-DVyDvTdj-B4255Lor.js';
import './Screen-Dtn4lspb-C9EO3h9i.js';
import './index-CWARkn2w-BPXJP7IH.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{closePrivyModal:s}=l(),{data:c,navigate:p}=u(),d=We(),u$2=P(),C=c?.externalConnectWallet?.description,j=A(c?.externalConnectWallet?.walletList??d.appearance.walletList),E=A(c?.externalConnectWallet?.walletChainType??d.appearance.walletChainType);return u$1(G,{walletList:j.current,walletChainType:E.current,preSelectedWalletId:c?.externalConnectWallet?.preSelectedWalletId,hideHeader:c?.externalConnectWallet?.hideHeader,onBack:c?.funding?()=>p("FundingMethodSelectionScreen"):void 0,onClose:()=>{u$2("connectWallet","onError",i.GENERIC_CONNECT_WALLET_ERROR),s();},onConnect:({connector:e,wallet:t})=>{u$2("connectWallet","onSuccess",{wallet:t});let o=c?.externalConnectWallet?.onCompleteNavigateTo;o?p(o({address:t.address,walletClientType:e?.walletClientType,walletChainType:e?.chainType})):s();},onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),u$2("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),u$2("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},customDescription:C,app:d,connectOnly:true})},isUnauthenticatedScreem:true};

export { s as ConnectOnlyLandingScreen, s as default };
