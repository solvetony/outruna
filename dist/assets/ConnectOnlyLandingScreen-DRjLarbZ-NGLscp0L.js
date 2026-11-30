import { l, u, W as We, P, A, a as u$1, t, i } from './index-ErkifAAg.js';
import { G } from './ConnectWalletView-BLywHxyt-gvtDQk8v.js';
import './QrCode-cA9rnMIN-D2Qd85X1.js';
import './ModalFooter-BldNwiHO-lCzcT93B.js';
import './CopyableText-CQapvaMr-CxkSWB-R.js';
import './check-DH6iRJdb.js';
import './createLucideIcon-TI65jBaZ.js';
import './copy-CsuGVWW0.js';
import './Link-BdDilT2T-y-H1B_WS.js';
import './EmailInputForm-Cqo1mda8-ChXQ7Z6o.js';
import './ErrorMessage-D8VaAP5m-C-SSY1yI.js';
import './useI18n-DJGbXMkU-BpPKl6UM.js';
import './WalletCards-DH1rqayz-Dd3GBknV.js';
import './styles-DVyDvTdj-X0Vb2VbA.js';
import './Screen-Dtn4lspb-SltiAPIq.js';
import './index-CWARkn2w-C4PFAALx.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{closePrivyModal:s}=l(),{data:c,navigate:p}=u(),d=We(),u$2=P(),C=c?.externalConnectWallet?.description,j=A(c?.externalConnectWallet?.walletList??d.appearance.walletList),E=A(c?.externalConnectWallet?.walletChainType??d.appearance.walletChainType);return u$1(G,{walletList:j.current,walletChainType:E.current,preSelectedWalletId:c?.externalConnectWallet?.preSelectedWalletId,hideHeader:c?.externalConnectWallet?.hideHeader,onBack:c?.funding?()=>p("FundingMethodSelectionScreen"):void 0,onClose:()=>{u$2("connectWallet","onError",i.GENERIC_CONNECT_WALLET_ERROR),s();},onConnect:({connector:e,wallet:t})=>{u$2("connectWallet","onSuccess",{wallet:t});let o=c?.externalConnectWallet?.onCompleteNavigateTo;o?p(o({address:t.address,walletClientType:e?.walletClientType,walletChainType:e?.chainType})):s();},onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),u$2("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),u$2("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},customDescription:C,app:d,connectOnly:true})},isUnauthenticatedScreem:true};

export { s as ConnectOnlyLandingScreen, s as default };
