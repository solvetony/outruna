import { l, u, W as We, P, A, a as u$1, t, i, q } from './index-DEcrhgvi.js';
import { G } from './ConnectWalletView-BLywHxyt-DCmgGL3Z.js';
import './QrCode-cA9rnMIN-CFursvbU.js';
import './ModalFooter-BldNwiHO-Bp-SvOqk.js';
import './CopyableText-CQapvaMr-9bPDYnfi.js';
import './check-DnCj62Iw.js';
import './createLucideIcon-BsmS0AzE.js';
import './copy-Dahthq1M.js';
import './Link-BdDilT2T-DuMC4Iyi.js';
import './EmailInputForm-Cqo1mda8-KIfBrauK.js';
import './ErrorMessage-D8VaAP5m-BksaRMdz.js';
import './useI18n-DJGbXMkU-D262HMkR.js';
import './WalletCards-DH1rqayz-CQwbxDER.js';
import './styles-DVyDvTdj-zjCLurZ6.js';
import './Screen-Dtn4lspb-Cr4IljgZ.js';
import './index-CWARkn2w-Dd2dYyyL.js';
import './dijkstra-3x-KSy8X.js';

const s={component:()=>{let{setWalletConnectionStatus:s,closePrivyModal:p,inProgressAuthFlowRef:u$2}=l(),{data:d,navigate:j}=u(),C=We(),W=P(),w=d?.externalConnectWallet?.description,f=A(d?.externalConnectWallet?.walletList??C.appearance.walletList),E=A(d?.externalConnectWallet?.walletChainType??C.appearance.walletChainType),h=f.current,v=E.current,x="link"===u$2.current?void 0:()=>j("LandingScreen");return u$1(G,{walletList:h,walletChainType:v,onClose:p,onConnect:q((({connector:e,wallet:t})=>{W("connectWallet","onSuccess",{wallet:t}),s({status:"connected",connectedWallet:t,connector:e,connectError:null,connectRetry:()=>null}),j("ConnectionStatusScreen",!d?.externalConnectWallet?.preSelectedWalletId);}),[s,j,d?.login?.disableSignup,d?.externalConnectWallet?.preSelectedWalletId]),onConnectError:e=>{e instanceof t?(console.warn(e.cause?e.cause:e.message),W("connectWallet","onError",e.privyErrorCode||i.GENERIC_CONNECT_WALLET_ERROR)):(console.warn(e),W("connectWallet","onError",i.UNKNOWN_CONNECT_WALLET_ERROR));},onBack:x,customDescription:w||"",preSelectedWalletId:d?.externalConnectWallet?.preSelectedWalletId,app:C})},isUnauthenticatedScreem:true};

export { s as AuthenticateWithWalletScreen, s as default };
