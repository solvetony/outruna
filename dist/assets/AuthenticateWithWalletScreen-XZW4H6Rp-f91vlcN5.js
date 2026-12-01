import { l, u, W as We, P, A, a as u$1, t, i, q } from './index-BJ8hzVx3.js';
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

const s={component:()=>{let{setWalletConnectionStatus:s,closePrivyModal:p,inProgressAuthFlowRef:u$2}=l(),{data:d,navigate:j}=u(),C=We(),W=P(),w=d?.externalConnectWallet?.description,f=A(d?.externalConnectWallet?.walletList??C.appearance.walletList),E=A(d?.externalConnectWallet?.walletChainType??C.appearance.walletChainType),h=f.current,v=E.current,x="link"===u$2.current?void 0:()=>j("LandingScreen");return u$1(G,{walletList:h,walletChainType:v,onClose:p,onConnect:q((({connector:e,wallet:t})=>{W("connectWallet","onSuccess",{wallet:t}),s({status:"connected",connectedWallet:t,connector:e,connectError:null,connectRetry:()=>null}),j("ConnectionStatusScreen",!d?.externalConnectWallet?.preSelectedWalletId);}),[s,j,d?.login?.disableSignup,d?.externalConnectWallet?.preSelectedWalletId]),onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),W("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),W("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},onBack:x,customDescription:w||"",preSelectedWalletId:d?.externalConnectWallet?.preSelectedWalletId,app:C})},isUnauthenticatedScreem:true};

export { s as AuthenticateWithWalletScreen, s as default };
