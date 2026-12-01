import { l, u, W as We, P, A, a as u$1, t, i } from './index-BKdoIBiI.js';
import { G } from './ConnectWalletView-BLywHxyt-hDMeEwtv.js';
import './QrCode-cA9rnMIN-6PNgINvQ.js';
import './ModalFooter-BldNwiHO-CAVVpcFc.js';
import './CopyableText-CQapvaMr-CmKzdDTe.js';
import './check-Cf7_Djir.js';
import './createLucideIcon-dlP93-KT.js';
import './copy-DPwk34aJ.js';
import './Link-BdDilT2T-B1ZT4SBM.js';
import './EmailInputForm-Cqo1mda8-BhSTp0rj.js';
import './ErrorMessage-D8VaAP5m-DVc5z-x8.js';
import './useI18n-DJGbXMkU-wUFG8LOD.js';
import './WalletCards-DH1rqayz-TVrxLr2E.js';
import './styles-DVyDvTdj-Cz4wKtgb.js';
import './Screen-Dtn4lspb-mkBtB37d.js';
import './index-CWARkn2w-gCT3isWo.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{closePrivyModal:s}=l(),{data:c,navigate:p}=u(),d=We(),u$2=P(),C=c?.externalConnectWallet?.description,j=A(c?.externalConnectWallet?.walletList??d.appearance.walletList),E=A(c?.externalConnectWallet?.walletChainType??d.appearance.walletChainType);return u$1(G,{walletList:j.current,walletChainType:E.current,preSelectedWalletId:c?.externalConnectWallet?.preSelectedWalletId,hideHeader:c?.externalConnectWallet?.hideHeader,onBack:c?.funding?()=>p("FundingMethodSelectionScreen"):void 0,onClose:()=>{u$2("connectWallet","onError",i.GENERIC_CONNECT_WALLET_ERROR),s();},onConnect:({connector:e,wallet:t})=>{u$2("connectWallet","onSuccess",{wallet:t});let o=c?.externalConnectWallet?.onCompleteNavigateTo;o?p(o({address:t.address,walletClientType:e?.walletClientType,walletChainType:e?.chainType})):s();},onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),u$2("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),u$2("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},customDescription:C,app:d,connectOnly:true})},isUnauthenticatedScreem:true};

export { s as ConnectOnlyLandingScreen, s as default };
