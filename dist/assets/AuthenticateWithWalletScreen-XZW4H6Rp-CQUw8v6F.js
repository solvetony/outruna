import { l, u, W as We, P, A, a as u$1, t, i, q } from './index-DHh91Ja1.js';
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

const s={component:()=>{let{setWalletConnectionStatus:s,closePrivyModal:p,inProgressAuthFlowRef:u$2}=l(),{data:d,navigate:j}=u(),C=We(),W=P(),w=d?.externalConnectWallet?.description,f=A(d?.externalConnectWallet?.walletList??C.appearance.walletList),E=A(d?.externalConnectWallet?.walletChainType??C.appearance.walletChainType),h=f.current,v=E.current,x="link"===u$2.current?void 0:()=>j("LandingScreen");return u$1(G,{walletList:h,walletChainType:v,onClose:p,onConnect:q((({connector:e,wallet:t})=>{W("connectWallet","onSuccess",{wallet:t}),s({status:"connected",connectedWallet:t,connector:e,connectError:null,connectRetry:()=>null}),j("ConnectionStatusScreen",!d?.externalConnectWallet?.preSelectedWalletId);}),[s,j,d?.login?.disableSignup,d?.externalConnectWallet?.preSelectedWalletId]),onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),W("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),W("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},onBack:x,customDescription:w||"",preSelectedWalletId:d?.externalConnectWallet?.preSelectedWalletId,app:C})},isUnauthenticatedScreem:true};

export { s as AuthenticateWithWalletScreen, s as default };
