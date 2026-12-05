import { l, u, W as We, P, A, a as u$1, t, i, q } from './index-Dh4ts_wE.js';
import { G } from './ConnectWalletView-BLywHxyt-BmFqmnL-.js';
import './QrCode-cA9rnMIN-BNURJC2-.js';
import './ModalFooter-BldNwiHO-CuLk3ZMg.js';
import './CopyableText-CQapvaMr-BDJIi6VL.js';
import './check-C4Jvd5N8.js';
import './createLucideIcon-Dx3icGN4.js';
import './copy-i1y0WB3U.js';
import './Link-BdDilT2T-DnTKjJLe.js';
import './EmailInputForm-Cqo1mda8-BgtpUGEC.js';
import './ErrorMessage-D8VaAP5m-E4yNtZSX.js';
import './useI18n-DJGbXMkU-Dv22bL1c.js';
import './WalletCards-DH1rqayz-BKQ6v1kw.js';
import './styles-DVyDvTdj-CqmRIo4B.js';
import './Screen-Dtn4lspb-CGyQE6LL.js';
import './index-CWARkn2w-Dn5iGm8S.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{setWalletConnectionStatus:s,closePrivyModal:p,inProgressAuthFlowRef:u$2}=l(),{data:d,navigate:j}=u(),C=We(),W=P(),w=d?.externalConnectWallet?.description,f=A(d?.externalConnectWallet?.walletList??C.appearance.walletList),E=A(d?.externalConnectWallet?.walletChainType??C.appearance.walletChainType),h=f.current,v=E.current,x="link"===u$2.current?void 0:()=>j("LandingScreen");return u$1(G,{walletList:h,walletChainType:v,onClose:p,onConnect:q((({connector:e,wallet:t})=>{W("connectWallet","onSuccess",{wallet:t}),s({status:"connected",connectedWallet:t,connector:e,connectError:null,connectRetry:()=>null}),j("ConnectionStatusScreen",!d?.externalConnectWallet?.preSelectedWalletId);}),[s,j,d?.login?.disableSignup,d?.externalConnectWallet?.preSelectedWalletId]),onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),W("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),W("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},onBack:x,customDescription:w||"",preSelectedWalletId:d?.externalConnectWallet?.preSelectedWalletId,app:C})},isUnauthenticatedScreem:true};

export { s as AuthenticateWithWalletScreen, s as default };
