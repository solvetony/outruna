import { l, u, W as We, P, A, a as u$1, t, i } from './index-ClQ_Cg2G.js';
import { G } from './ConnectWalletView-BLywHxyt-B9IzUhtb.js';
import './QrCode-cA9rnMIN-DV2QV4pH.js';
import './ModalFooter-BldNwiHO-tSvdii2z.js';
import './CopyableText-CQapvaMr-DpNmEfND.js';
import './check-xjeX3L34.js';
import './createLucideIcon-D_Zje423.js';
import './copy-HACFV7So.js';
import './Link-BdDilT2T-BZDp8tzN.js';
import './EmailInputForm-Cqo1mda8-BhxBz0O9.js';
import './ErrorMessage-D8VaAP5m-T6Avy8RT.js';
import './useI18n-DJGbXMkU-B-05CGeX.js';
import './WalletCards-DH1rqayz-B2KSod7Q.js';
import './styles-DVyDvTdj-FT4alRgk.js';
import './Screen-Dtn4lspb-DwH0wk_Y.js';
import './index-CWARkn2w-wXsnFLlP.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{closePrivyModal:s}=l(),{data:c,navigate:p}=u(),d=We(),u$2=P(),C=c?.externalConnectWallet?.description,j=A(c?.externalConnectWallet?.walletList??d.appearance.walletList),E=A(c?.externalConnectWallet?.walletChainType??d.appearance.walletChainType);return u$1(G,{walletList:j.current,walletChainType:E.current,preSelectedWalletId:c?.externalConnectWallet?.preSelectedWalletId,hideHeader:c?.externalConnectWallet?.hideHeader,onBack:c?.funding?()=>p("FundingMethodSelectionScreen"):void 0,onClose:()=>{u$2("connectWallet","onError",i.GENERIC_CONNECT_WALLET_ERROR),s();},onConnect:({connector:e,wallet:t})=>{u$2("connectWallet","onSuccess",{wallet:t});let o=c?.externalConnectWallet?.onCompleteNavigateTo;o?p(o({address:t.address,walletClientType:e?.walletClientType,walletChainType:e?.chainType})):s();},onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),u$2("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),u$2("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},customDescription:C,app:d,connectOnly:true})},isUnauthenticatedScreem:true};

export { s as ConnectOnlyLandingScreen, s as default };
