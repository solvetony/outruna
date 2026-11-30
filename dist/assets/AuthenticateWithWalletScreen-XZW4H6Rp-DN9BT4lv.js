import { l, u, W as We, P, A, a as u$1, t, i, q } from './index-wv8tM2g-.js';
import { G } from './ConnectWalletView-BLywHxyt-BRLzx7Kc.js';
import './QrCode-cA9rnMIN-Ddca0UB6.js';
import './ModalFooter-BldNwiHO-Cux01sT_.js';
import './CopyableText-CQapvaMr-BrOv7F09.js';
import './check-DOtdx4I2.js';
import './createLucideIcon-Df_D89Z0.js';
import './copy-XyjSIynZ.js';
import './Link-BdDilT2T-CyCxMy6e.js';
import './EmailInputForm-Cqo1mda8-IreX54UV.js';
import './ErrorMessage-D8VaAP5m-e5wGjvCK.js';
import './useI18n-DJGbXMkU-B-COjGxY.js';
import './WalletCards-DH1rqayz-CeXAd24k.js';
import './styles-DVyDvTdj-JomMFYq6.js';
import './Screen-Dtn4lspb-C4gSsUk8.js';
import './index-CWARkn2w-CnqO9DIE.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{setWalletConnectionStatus:s,closePrivyModal:p,inProgressAuthFlowRef:u$2}=l(),{data:d,navigate:j}=u(),C=We(),W=P(),w=d?.externalConnectWallet?.description,f=A(d?.externalConnectWallet?.walletList??C.appearance.walletList),E=A(d?.externalConnectWallet?.walletChainType??C.appearance.walletChainType),h=f.current,v=E.current,x="link"===u$2.current?void 0:()=>j("LandingScreen");return u$1(G,{walletList:h,walletChainType:v,onClose:p,onConnect:q((({connector:e,wallet:t})=>{W("connectWallet","onSuccess",{wallet:t}),s({status:"connected",connectedWallet:t,connector:e,connectError:null,connectRetry:()=>null}),j("ConnectionStatusScreen",!d?.externalConnectWallet?.preSelectedWalletId);}),[s,j,d?.login?.disableSignup,d?.externalConnectWallet?.preSelectedWalletId]),onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),W("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),W("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},onBack:x,customDescription:w||"",preSelectedWalletId:d?.externalConnectWallet?.preSelectedWalletId,app:C})},isUnauthenticatedScreem:true};

export { s as AuthenticateWithWalletScreen, s as default };
