
import { Box, Typography, Container } from '@mui/material';
import { useTranslation } from 'react-i18next';

function Footer() {
  const { t } = useTranslation('common');

  return (
    <Box
      component="footer"
      sx={{
        backgroundColor: 'primary.main',
        color: 'white',
        py: 3,
        mt: 'auto',
      }}
    >
      <Container maxWidth="lg" sx={{ position: 'relative' }}>
        <Box
          sx={{
            position: { sm: 'absolute' },
            left: 0,
            top: '50%',
            transform: { sm: 'translateY(-50%)' },
            textAlign: 'center',
            mb: { xs: 2, sm: 0 },
          }}
        >
          <Typography variant="body2">
            {t('footer.designedBy')}
          </Typography>
          <Typography variant="body2">
            Jorhan Vega Carvajal
          </Typography>
          <Typography variant="body2">
            Camila Muñoz Durán
          </Typography>
        </Box>

        {/* Textos del centro centrados perfectamente */}
        <Typography variant="body1" align="center">
          AraduPetVet - {t('footer.vetManagement')}
        </Typography>

        <Typography variant="body2" align="center" sx={{ mt: 1 }}>
          {t('footer.copyright', { year: new Date().getFullYear() })}
        </Typography>
      </Container>
    </Box>
  );
}

export default Footer;
