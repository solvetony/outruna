import { l, u, W as We, P, A, a as u$1, t, i, q } from './index-Dcb3WQ3p.js';
import { G } from './ConnectWalletView-BLywHxyt-CiAikLoz.js';
import './QrCode-cA9rnMIN-DUiPHpIp.js';
import './ModalFooter-BldNwiHO-CZiUHQFv.js';
import './CopyableText-CQapvaMr-BR8yv0TM.js';
import './check-DD1B5-fk.js';
import './createLucideIcon-BTSN77dr.js';
import './copy-Cae5cW5u.js';
import './Link-BdDilT2T-B3j7Ja8K.js';
import './EmailInputForm-Cqo1mda8-DQYd1wtt.js';
import './ErrorMessage-D8VaAP5m-CjaZ2Uw0.js';
import './useI18n-DJGbXMkU-BtTtMNLd.js';
import './WalletCards-DH1rqayz-RQS0CW5d.js';
import './styles-DVyDvTdj-BXgBGafG.js';
import './Screen-Dtn4lspb-YnSZfEeI.js';
import './index-CWARkn2w-BgZ54DXK.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{setWalletConnectionStatus:s,closePrivyModal:p,inProgressAuthFlowRef:u$2}=l(),{data:d,navigate:j}=u(),C=We(),W=P(),w=d?.externalConnectWallet?.description,f=A(d?.externalConnectWallet?.walletList??C.appearance.walletList),E=A(d?.externalConnectWallet?.walletChainType??C.appearance.walletChainType),h=f.current,v=E.current,x="link"===u$2.current?void 0:()=>j("LandingScreen");return u$1(G,{walletList:h,walletChainType:v,onClose:p,onConnect:q((({connector:e,wallet:t})=>{W("connectWallet","onSuccess",{wallet:t}),s({status:"connected",connectedWallet:t,connector:e,connectError:null,connectRetry:()=>null}),j("ConnectionStatusScreen",!d?.externalConnectWallet?.preSelectedWalletId);}),[s,j,d?.login?.disableSignup,d?.externalConnectWallet?.preSelectedWalletId]),onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),W("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),W("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},onBack:x,customDescription:w||"",preSelectedWalletId:d?.externalConnectWallet?.preSelectedWalletId,app:C})},isUnauthenticatedScreem:true};

export { s as AuthenticateWithWalletScreen, s as default };
