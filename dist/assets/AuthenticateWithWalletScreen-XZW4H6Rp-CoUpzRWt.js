import { l, u, W as We, P, A, a as u$1, t, i, q } from './index-CRiM25BG.js';
import { G } from './ConnectWalletView-BLywHxyt-B8SSWLGF.js';
import './QrCode-cA9rnMIN-CElxdnv5.js';
import './ModalFooter-BldNwiHO-DCzcXCXN.js';
import './CopyableText-CQapvaMr-5lazVyh7.js';
import './check-eKnLyHu0.js';
import './createLucideIcon-3T1-lst4.js';
import './copy-DPZKe_SI.js';
import './Link-BdDilT2T-BZFA9LCZ.js';
import './EmailInputForm-Cqo1mda8-DrX_GM5O.js';
import './ErrorMessage-D8VaAP5m-cEURRdJK.js';
import './useI18n-DJGbXMkU-Dvd_YFEj.js';
import './WalletCards-DH1rqayz-BjqLbd_S.js';
import './styles-DVyDvTdj-mX8_GTI8.js';
import './Screen-Dtn4lspb-ijZ-jDdC.js';
import './index-CWARkn2w-CFJR9Ioq.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{setWalletConnectionStatus:s,closePrivyModal:p,inProgressAuthFlowRef:u$2}=l(),{data:d,navigate:j}=u(),C=We(),W=P(),w=d?.externalConnectWallet?.description,f=A(d?.externalConnectWallet?.walletList??C.appearance.walletList),E=A(d?.externalConnectWallet?.walletChainType??C.appearance.walletChainType),h=f.current,v=E.current,x="link"===u$2.current?void 0:()=>j("LandingScreen");return u$1(G,{walletList:h,walletChainType:v,onClose:p,onConnect:q((({connector:e,wallet:t})=>{W("connectWallet","onSuccess",{wallet:t}),s({status:"connected",connectedWallet:t,connector:e,connectError:null,connectRetry:()=>null}),j("ConnectionStatusScreen",!d?.externalConnectWallet?.preSelectedWalletId);}),[s,j,d?.login?.disableSignup,d?.externalConnectWallet?.preSelectedWalletId]),onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),W("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),W("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},onBack:x,customDescription:w||"",preSelectedWalletId:d?.externalConnectWallet?.preSelectedWalletId,app:C})},isUnauthenticatedScreem:true};

export { s as AuthenticateWithWalletScreen, s as default };
