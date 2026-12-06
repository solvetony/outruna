import { l, u, W as We, P, A, a as u$1, t, i, q } from './index-BK2O8nhS.js';
import { G } from './ConnectWalletView-BLywHxyt-CVU4qc5I.js';
import './QrCode-cA9rnMIN-LoGufXd4.js';
import './ModalFooter-BldNwiHO-DCuCUOJ-.js';
import './CopyableText-CQapvaMr-CxfFIT9j.js';
import './check-ui29NTC2.js';
import './createLucideIcon-UonhZDUb.js';
import './copy-3z6DiP6F.js';
import './Link-BdDilT2T-FR5xsjgY.js';
import './EmailInputForm-Cqo1mda8-C0qTd1oT.js';
import './ErrorMessage-D8VaAP5m-BjkU9u70.js';
import './useI18n-DJGbXMkU-DMgOl0PM.js';
import './WalletCards-DH1rqayz-DC2tW-uL.js';
import './styles-DVyDvTdj-BY4kDMfw.js';
import './Screen-Dtn4lspb-iKDr0kBj.js';
import './index-CWARkn2w-BTSXFxDP.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{setWalletConnectionStatus:s,closePrivyModal:p,inProgressAuthFlowRef:u$2}=l(),{data:d,navigate:j}=u(),C=We(),W=P(),w=d?.externalConnectWallet?.description,f=A(d?.externalConnectWallet?.walletList??C.appearance.walletList),E=A(d?.externalConnectWallet?.walletChainType??C.appearance.walletChainType),h=f.current,v=E.current,x="link"===u$2.current?void 0:()=>j("LandingScreen");return u$1(G,{walletList:h,walletChainType:v,onClose:p,onConnect:q((({connector:e,wallet:t})=>{W("connectWallet","onSuccess",{wallet:t}),s({status:"connected",connectedWallet:t,connector:e,connectError:null,connectRetry:()=>null}),j("ConnectionStatusScreen",!d?.externalConnectWallet?.preSelectedWalletId);}),[s,j,d?.login?.disableSignup,d?.externalConnectWallet?.preSelectedWalletId]),onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),W("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),W("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},onBack:x,customDescription:w||"",preSelectedWalletId:d?.externalConnectWallet?.preSelectedWalletId,app:C})},isUnauthenticatedScreem:true};

export { s as AuthenticateWithWalletScreen, s as default };
