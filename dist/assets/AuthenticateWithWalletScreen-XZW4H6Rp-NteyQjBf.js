import { l, u, W as We, P, A, a as u$1, t, i, q } from './index-BKdoIBiI.js';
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

const s={component:()=>{let{setWalletConnectionStatus:s,closePrivyModal:p,inProgressAuthFlowRef:u$2}=l(),{data:d,navigate:j}=u(),C=We(),W=P(),w=d?.externalConnectWallet?.description,f=A(d?.externalConnectWallet?.walletList??C.appearance.walletList),E=A(d?.externalConnectWallet?.walletChainType??C.appearance.walletChainType),h=f.current,v=E.current,x="link"===u$2.current?void 0:()=>j("LandingScreen");return u$1(G,{walletList:h,walletChainType:v,onClose:p,onConnect:q((({connector:e,wallet:t})=>{W("connectWallet","onSuccess",{wallet:t}),s({status:"connected",connectedWallet:t,connector:e,connectError:null,connectRetry:()=>null}),j("ConnectionStatusScreen",!d?.externalConnectWallet?.preSelectedWalletId);}),[s,j,d?.login?.disableSignup,d?.externalConnectWallet?.preSelectedWalletId]),onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),W("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),W("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},onBack:x,customDescription:w||"",preSelectedWalletId:d?.externalConnectWallet?.preSelectedWalletId,app:C})},isUnauthenticatedScreem:true};

export { s as AuthenticateWithWalletScreen, s as default };
