import { Box, Typography, Button } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import HomeIcon from '@mui/icons-material/Home';
import { useTranslation } from 'react-i18next';

function PageNotFound() {
  const { t } = useTranslation('common');

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        minHeight: '60vh',
      }}
    >
      <Typography variant="h1" color="primary" sx={{ fontWeight: 'bold' }}>
        404
      </Typography>

      <Typography variant="h4" gutterBottom>
        {t('notFound.title')}
      </Typography>

      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        {t('notFound.description')}
      </Typography>

      <Button
        variant="contained"
        component={RouterLink}
        to="/"
        startIcon={<HomeIcon />}
      >
        {t('notFound.goHome')}
      </Button>
    </Box>
  );
}

export default PageNotFound;
