import { l, u, W as We, P, A, a as u$1, t, i } from './index-BJ8hzVx3.js';
import { G } from './ConnectWalletView-BLywHxyt-BVxjTrzf.js';
import './QrCode-cA9rnMIN-CiGVn2Yq.js';
import './ModalFooter-BldNwiHO-Cg-Kewje.js';
import './CopyableText-CQapvaMr-Dx7v2bOg.js';
import './check-Dx0JAU-6.js';
import './createLucideIcon-88RFifbv.js';
import './copy-a5IdJcZZ.js';
import './Link-BdDilT2T-BZvqwFQo.js';
import './EmailInputForm-Cqo1mda8-CUd6Oyvp.js';
import './ErrorMessage-D8VaAP5m-B-vRNCzB.js';
import './useI18n-DJGbXMkU-C1bOv0X2.js';
import './WalletCards-DH1rqayz-q07YT8o-.js';
import './styles-DVyDvTdj-BHWrOq8O.js';
import './Screen-Dtn4lspb-C2eRGwQb.js';
import './index-CWARkn2w-BbeY-ITv.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{closePrivyModal:s}=l(),{data:c,navigate:p}=u(),d=We(),u$2=P(),C=c?.externalConnectWallet?.description,j=A(c?.externalConnectWallet?.walletList??d.appearance.walletList),E=A(c?.externalConnectWallet?.walletChainType??d.appearance.walletChainType);return u$1(G,{walletList:j.current,walletChainType:E.current,preSelectedWalletId:c?.externalConnectWallet?.preSelectedWalletId,hideHeader:c?.externalConnectWallet?.hideHeader,onBack:c?.funding?()=>p("FundingMethodSelectionScreen"):void 0,onClose:()=>{u$2("connectWallet","onError",i.GENERIC_CONNECT_WALLET_ERROR),s();},onConnect:({connector:e,wallet:t})=>{u$2("connectWallet","onSuccess",{wallet:t});let o=c?.externalConnectWallet?.onCompleteNavigateTo;o?p(o({address:t.address,walletClientType:e?.walletClientType,walletChainType:e?.chainType})):s();},onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),u$2("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),u$2("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},customDescription:C,app:d,connectOnly:true})},isUnauthenticatedScreem:true};

export { s as ConnectOnlyLandingScreen, s as default };
