// src/page/teleconsultation/TeleconsultationPage.jsx
import React from "react";
import { useParams, useSearchParams, useNavigate, useLocation } from "react-router-dom";
import { Container, Box, Stack, Typography, Button, Snackbar, Alert, CircularProgress } from "@mui/material";
import { usersAPI, consultationsAPI } from "../../services/api";

export default function TeleconsultationPage() {
  const { roomName: roomParam = "" } = useParams();
  const [qs] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [me, setMe] = React.useState(null);
  const [snack, setSnack] = React.useState({ open: false, msg: "", sev: "success" });
  const [authChecked, setAuthChecked] = React.useState(false);

  const [session, setSession] = React.useState({ domain: "", roomName: roomParam, jwt: "" });
  const [loadingSession, setLoadingSession] = React.useState(false);
  const [prepared, setPrepared] = React.useState(false);

  const rvIdFromQuery = qs.get("rv");
  const rvIdFromRoom = /^\s*(\d+)/.exec(roomParam || "")?.[1];
  const rendezVousId = Number(rvIdFromQuery || rvIdFromRoom) || null;

  const toast = (msg, sev = "success") => {
    console.log(`📢 Toast [${sev}]:`, msg);
    setSnack({ open: true, msg, sev });
  };

  // Vérifier l'authentification - TOUJOURS appelé
  React.useEffect(() => {
    const checkAuth = async () => {
      try {
        console.log('🔍 Vérification de l\'authentification...');
        
        // Vérifier d'abord si un token existe
        const token = localStorage.getItem('token');
        if (!token) {
          console.warn('❌ Aucun token trouvé dans localStorage');
          toast("Veuillez vous connecter pour accéder à la téléconsultation", "error");
          setTimeout(() => navigate('/login'), 2000);
          setAuthChecked(true); // ⚠️ IMPORTANT: Toujours mettre à jour authChecked
          return;
        }

        console.log('✅ Token trouvé, chargement du profil...');
        const prof = await usersAPI.getProfile();
        setMe(prof?.data || prof || null);
        console.log('✅ Profil utilisateur chargé:', prof?.data || prof);
        
      } catch (error) {
        console.error('❌ Erreur lors de la vérification d\'authentification:', error);
        
        if (error.response?.status === 401) {
          toast("Session expirée. Veuillez vous reconnecter.", "error");
          // Nettoyer le localStorage
          localStorage.removeItem('token');
          localStorage.removeItem('authToken');
          localStorage.removeItem('user');
          // Rediriger vers login
          setTimeout(() => {
            navigate('/login', { 
              state: { 
                from: location.pathname,
                message: 'Votre session a expiré. Veuillez vous reconnecter.'
              }
            });
          }, 2000);
        } else {
          toast("Erreur de chargement du profil", "error");
        }
        setMe(null);
      } finally {
        setAuthChecked(true);
      }
    };

    checkAuth();
  }, [navigate, location]);

  // Préparer la session de consultation - TOUJOURS appelé
  React.useEffect(() => {
    const prepareSession = async () => {
      // ⚠️ CORRECTION: La condition est à l'intérieur du useEffect
      if (!me || !rendezVousId || prepared) return;

      const role = (me?.role || me?.utilisateur?.role || "").toLowerCase();
      const isPract = ['praticien', 'practicien', 'admin'].includes(role);

      console.log(`🎯 Préparation session - Rôle: ${role}, RendezVous: ${rendezVousId}, Praticien: ${isPract}`);
      
      setLoadingSession(true);
      try {
        const apiCall = isPract ? consultationsAPI.start : consultationsAPI.join;
        console.log(`📞 Appel API: ${isPract ? 'start' : 'join'}`);
        
        const res = await apiCall({ rendezVousId });
        console.log('✅ Réponse API consultation:', res);
        
        const data = res?.data?.data ?? res?.data ?? res;

        // Validation des données
        if (!data) {
          throw new Error('Aucune donnée reçue de l\'API');
        }

        const domain = (data?.domain || "").endsWith(".8x8.vc") ? data.domain : data?.jaasDomain || "";
        const roomName = data?.roomName || roomParam;
        const jwt = data?.jwt || "";
        const meetLink = data?.meetLink || null;

        // If no Jitsi/JAAS domain is provided, allow Google Meet flow when meetLink exists
        if (!domain && !meetLink) {
          throw new Error('Domaine Jitsi non configuré');
        }

        console.log('🎪 Session configurée:', { 
          domain, 
          roomName, 
          jwtLength: jwt?.length || 0,
          hasJWT: !!jwt,
          meetLink: !!meetLink,
        });

        setSession({ domain, roomName, jwt, meetLink });

          // Debug: decode JWT header & payload (safe — does not verify signature)
          if (jwt) {
            try {
              const parts = String(jwt).split('.');
              const decode = (s) => {
                try {
                  // atob for base64 decode, safe for browser
                  return JSON.parse(decodeURIComponent(Array.prototype.map.call(atob(s.replace(/-/g, '+').replace(/_/g, '/')), function(c) {
                    return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
                  }).join('')));
                } catch (e) {
                  try { return JSON.parse(atob(s)); } catch (e2) { return null; }
                }
              };
              const header = decode(parts[0]);
              const payload = decode(parts[1]);
              console.log('🧾 JWT header:', header);
              console.log('🧾 JWT payload:', payload);
              if (header?.kid && payload?.sub && String(header.kid) !== String(payload.sub)) {
                console.warn('⚠️ JWT debug: header.kid does not match payload.sub', { kid: header.kid, sub: payload.sub });
              }
            } catch (e) {
              console.warn('⚠️ Impossible de décoder le JWT pour debug:', e?.message || e);
            }
          }

        if (isPract && !jwt) {
          toast("Aucun jeton d'hôte fourni - vous serez modérateur si vous entrez en premier.", "info");
        } else if (jwt) {
          console.log('✅ JWT généré avec succès');
        }
        
        setPrepared(true);
        
      } catch (error) {
        console.error('❌ Erreur lors de la préparation de la session:', error);
        const errorMsg = error?.response?.data?.message || error?.message || "Impossible de préparer la session de consultation";
        toast(errorMsg, "error");
        
        // Si erreur 401, rediriger vers login
        if (error.response?.status === 401) {
          setTimeout(() => navigate('/login'), 3000);
        }
      } finally {
        setLoadingSession(false);
      }
    };

    prepareSession();
  }, [me, rendezVousId, prepared, roomParam, navigate]); // ⚠️ TOUJOURS les mêmes dépendances

  const userInfo = React.useMemo(() => {
    const u = me?.utilisateur || me || {};
    const displayName = [u?.prenom, u?.nom].filter(Boolean).join(" ").trim() || "Utilisateur";
    const userInfo = { 
      displayName, 
      email: u?.email || "" 
    };
    console.log('👤 UserInfo:', userInfo);
    return userInfo;
  }, [me]);

  const subject = React.useMemo(
    () => `Téléconsultation${rendezVousId ? ` — RDV #${rendezVousId}` : ""}`,
    [rendezVousId]
  );

  const Spinner = () => (
    <Box sx={{ p: 3, textAlign: "center", fontWeight: 600, display: "flex", gap: 1, alignItems: "center", justifyContent: "center" }}>
      <CircularProgress size={20} />
      Chargement de la visioconférence…
    </Box>
  );

  // Initialiser Jitsi - TOUJOURS appelé
  React.useEffect(() => {
    const initializeJitsi = () => {
      // Support Google Meet: if backend provided a meetLink or the roomName looks like a Meet code,
      // open Google Meet in a new tab instead of embedding Jitsi.
      const isJitsiDomain = !!(session.domain && (String(session.domain).endsWith('.8x8.vc') || /jitsi/i.test(session.domain)));
      const meetLinkFromRoom = session.roomName && /^[a-z0-9-]{2,}$/i.test(session.roomName) ? `https://meet.google.com/${session.roomName}` : null;
      const meetLink = session.meetLink || meetLinkFromRoom;

      if (!isJitsiDomain && !meetLink) {
        console.log('⏳ En attente des données de session (Jitsi ou Google Meet)...');
        return;
      }

      // If we should use Google Meet (no Jitsi domain but a meet link exists), open it in a new tab
      if (!isJitsiDomain && meetLink) {
        try {
          console.log('🌐 Ouvrir Google Meet:', meetLink);
          window.open(meetLink, '_blank');
          toast('Google Meet ouvert dans un nouvel onglet', 'info');
          return;
        } catch (err) {
          console.error('❌ Impossible d\'ouvrir Google Meet', err);
          toast("Erreur lors de l'ouverture de Google Meet", "error");
          return;
        }
      }

      // Otherwise proceed with Jitsi initialization
      const container = document.getElementById('jitsi-container');
      if (!container) {
        console.error('❌ Container Jitsi non trouvé');
        toast("Erreur d'initialisation de la visioconférence", "error");
        return;
      }

      if (!window.JitsiMeetExternalAPI) {
        console.error('❌ JitsiMeetExternalAPI non chargé');
        toast("Bibliothèque Jitsi non chargée", "error");
        return;
      }

      console.log('🚀 Initialisation de Jitsi Meet...', {
        domain: session.domain,
        roomName: session.roomName,
        hasJWT: !!session.jwt
      });
      
      try {
        const api = new window.JitsiMeetExternalAPI(session.domain, {
          roomName: session.roomName,
          jwt: session.jwt || undefined,
          parentNode: container,
          userInfo,
          configOverwrite: {
            subject,
            disableDeepLinking: true,
            startWithAudioMuted: true,
            startWithVideoMuted: true,
            startSilent: true,
            prejoinConfig: { enabled: true },
            disableThirdPartyRequests: true,
            analytics: { disabled: true }
          },
          interfaceConfigOverwrite: {
            HIDE_DEEP_LINKING_LOGO: true,
            MOBILE_APP_PROMO: false,
          },
        });

        // Donner explicitement les permissions à l'iframe
        const iframe = api.getIFrame?.();
        if (iframe) {
          iframe.setAttribute('allow', 'camera; microphone; fullscreen; display-capture; autoplay; clipboard-write');
          iframe.setAttribute('allowFullScreen', 'true');
        }

        // Événements Jitsi
        api?.on?.('videoConferenceJoined', () => {
          console.log('✅ Utilisateur a rejoint la conférence');
          toast("Connecté à la visioconférence", "success");
        });

        api?.on?.('readyToClose', () => {
          console.log('🔚 Conférence terminée');
          toast("Session de visioconférence terminée", "info");
        });

        api?.on?.('participantJoined', (participant) => {
          console.log('👤 Participant joint:', participant.displayName);
        });

        api?.on?.('error', (error) => {
          console.error('❌ Erreur Jitsi:', error);
          toast("Erreur de connexion à la visioconférence", "error");
        });

        return () => {
          console.log('🧹 Nettoyage de l\'API Jitsi');
          try {
            api?.dispose?.();
          } catch (disposeError) {
            console.warn('⚠️ Erreur lors du nettoyage Jitsi:', disposeError);
          }
        };
      } catch (error) {
        console.error('❌ Erreur lors de l\'initialisation de Jitsi:', error);
        toast("Erreur d'initialisation de la visioconférence", "error");
      }
    };

    initializeJitsi();
  }, [session.domain, session.roomName, session.jwt, subject, userInfo]); // ⚠️ TOUJOURS les mêmes dépendances

  // Afficher le spinner pendant la vérification d'authentification
  if (!authChecked) {
    return (
      <Container maxWidth="lg" sx={{ py: 4, textAlign: 'center' }}>
        <CircularProgress />
        <Typography variant="h6" sx={{ mt: 2 }}>
          Vérification de l'authentification...
        </Typography>
      </Container>
    );
  }

  // Afficher un message si pas d'utilisateur connecté
  if (!me) {
    return (
      <Container maxWidth="lg" sx={{ py: 4, textAlign: 'center' }}>
        <Typography variant="h6" color="error">
          Erreur d'authentification
        </Typography>
        <Typography sx={{ mt: 2 }}>
          Veuillez vous connecter pour accéder à la téléconsultation.
        </Typography>
        <Button 
          variant="contained" 
          sx={{ mt: 2 }}
          onClick={() => navigate('/login')}
        >
          Se connecter
        </Button>
      </Container>
    );
  }

  const ready = Boolean(session.domain && (session.roomName || roomParam) && prepared);

  return (
    <Container maxWidth="lg" sx={{ py: 1 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
        <Typography variant="h6" fontWeight={700}>{subject}</Typography>
        <Stack direction="row" spacing={1}>
          <Button 
            variant="outlined" 
            onClick={() => navigate(-1)} 
            disabled={loadingSession || !prepared}
          >
            Retour
          </Button>
        </Stack>
      </Stack>

      <Box sx={{ height: "78vh", borderRadius: 2, overflow: "hidden", boxShadow: 1, position: "relative" }}>
        <div id="jitsi-container" style={{ height: "78vh", width: "100%" }} />
        {!ready && <Spinner />}
      </Box>

      <Snackbar
        open={snack.open}
        autoHideDuration={6000}
        onClose={() => setSnack((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert severity={snack.sev} variant="filled">{snack.msg}</Alert>
      </Snackbar>
    </Container>
  );
}