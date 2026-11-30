import { l, u, W as We, P, A, a as u$1, t, i } from './index-6kbRxZLp.js';
import { G } from './ConnectWalletView-BLywHxyt-CJSAjb4A.js';
import './QrCode-cA9rnMIN-CS-pHXPu.js';
import './ModalFooter-BldNwiHO-B_kXKXqf.js';
import './CopyableText-CQapvaMr-DGW3SNTz.js';
import './check-CDw1Dx3-.js';
import './createLucideIcon-qzvEujqK.js';
import './copy-CG9NFavV.js';
import './Link-BdDilT2T-CSdBn5Dv.js';
import './EmailInputForm-Cqo1mda8-h5Mo-mPn.js';
import './ErrorMessage-D8VaAP5m-B-Zk0edg.js';
import './useI18n-DJGbXMkU-BGQ_QUkh.js';
import './WalletCards-DH1rqayz-wWABh1jA.js';
import './styles-DVyDvTdj-_EtEqQw_.js';
import './Screen-Dtn4lspb-CrNueqyO.js';
import './index-CWARkn2w-DiLRv-K3.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{closePrivyModal:s}=l(),{data:c,navigate:p}=u(),d=We(),u$2=P(),C=c?.externalConnectWallet?.description,j=A(c?.externalConnectWallet?.walletList??d.appearance.walletList),E=A(c?.externalConnectWallet?.walletChainType??d.appearance.walletChainType);return u$1(G,{walletList:j.current,walletChainType:E.current,preSelectedWalletId:c?.externalConnectWallet?.preSelectedWalletId,hideHeader:c?.externalConnectWallet?.hideHeader,onBack:c?.funding?()=>p("FundingMethodSelectionScreen"):void 0,onClose:()=>{u$2("connectWallet","onError",i.GENERIC_CONNECT_WALLET_ERROR),s();},onConnect:({connector:e,wallet:t})=>{u$2("connectWallet","onSuccess",{wallet:t});let o=c?.externalConnectWallet?.onCompleteNavigateTo;o?p(o({address:t.address,walletClientType:e?.walletClientType,walletChainType:e?.chainType})):s();},onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),u$2("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),u$2("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},customDescription:C,app:d,connectOnly:true})},isUnauthenticatedScreem:true};

export { s as ConnectOnlyLandingScreen, s as default };
