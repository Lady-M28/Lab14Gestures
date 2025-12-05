import React, { useRef, useState } from 'react';
import {
  StyleSheet,
  View,
  Animated,
  PanResponder,
  Dimensions,
  Text,
} from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const CARD_WIDTH = 300;
const CARD_HEIGHT = 450;

const DraggableCard = ({ color, zIndex, onBringToFront, onDismiss }) => {
  const pan = useRef(new Animated.ValueXY()).current;
  const rotate = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;

  const rotateInterpolate = rotate.interpolate({
    inputRange: [-200, 0, 200],
    outputRange: ['-20deg', '0deg', '20deg'],
    extrapolate: 'clamp',
  });

  const animatedStyle = {
    transform: [
      { translateX: pan.x },
      { translateY: pan.y },
      { rotate: rotateInterpolate },
      { scale },
    ],
    zIndex,
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        onBringToFront();
        Animated.spring(scale, { toValue: 1.05, friction: 7, useNativeDriver: true }).start();
      },
      onPanResponderMove: (evt, gesture) => {
        pan.setValue({ x: gesture.dx, y: gesture.dy });
        rotate.setValue(gesture.dx);
      },
      onPanResponderRelease: (evt, gesture) => {
        const shouldDismiss = Math.abs(gesture.dx) > 150 || Math.abs(gesture.vx) > 800;

        if (shouldDismiss) {
          const direction = gesture.vx > 0 ? 1 : -1;
          Animated.parallel([
            Animated.decay(pan, {
              velocity: { x: gesture.vx * 3, y: gesture.vy },
              deceleration: 0.985,
              useNativeDriver: true,
            }),
            Animated.timing(rotate, {
              toValue: direction * 720,
              duration: 500,
              useNativeDriver: true,
            }),
          ]).start(() => onDismiss?.());
        } else {
          // Spring back to center
          Animated.parallel([
            Animated.spring(pan, {
              toValue: { x: 0, y: 0 },
              friction: 6,
              tension: 100,
              useNativeDriver: true,
            }),
            Animated.spring(rotate, { toValue: 0, friction: 8, useNativeDriver: true }),
            Animated.spring(scale, { toValue: 1, friction: 7, useNativeDriver: true }),
          ]).start();
        }
      },
    })
  ).current;

  // Simple double-tap detection using timestamp
  const lastTap = useRef(null);
  const handleDoubleTap = () => {
    const now = Date.now();
    if (lastTap.current && now - lastTap.current < 300) {
      Animated.parallel([
        Animated.spring(pan, { toValue: { x: 0, y: 0 }, friction: 6, useNativeDriver: true }),
        Animated.spring(rotate, { toValue: 0, friction: 8, useNativeDriver: true }),
      ]).start();
    }
    lastTap.current = now;
  };

  return (
    <Animated.View
      style={[styles.cardContainer, animatedStyle]}
      {...panResponder.panHandlers}
      onTouchEnd={handleDoubleTap}
    >
      <View style={[styles.card, { backgroundColor: color }]}>
        <Text style={styles.text}>Drag me!</Text>
        <Text style={styles.smallText}>Double tap → reset</Text>
        <Text style={styles.smallText}>Swipe → dismiss</Text>
      </View>
    </Animated.View>
  );
};

export default function App() {
  const [cards, setCards] = useState([
    { id: 1, color: '#FF6B6B' },
    { id: 2, color: '#4ECDC4' },
    { id: 3, color: '#45B7D1' },
    { id: 4, color: '#FFA07A' },
    { id: 5, color: '#98D8C8' },
  ]);

  const bringToFront = (id) => {
    setCards((prev) => {
      const card = prev.find((c) => c.id === id);
      const others = prev.filter((c) => c.id !== id);
      return [...others, card];
    });
  };

  const dismissCard = (id) => {
    setCards((prev) => prev.filter((c) => c.id !== id));
  };

  return (
    <View style={styles.container}>
      {cards.map((card, index) => (
        <DraggableCard
          key={card.id}
          color={card.color}
          zIndex={cards.length - index} 
          onBringToFront={() => bringToFront(card.id)}
          onDismiss={() => dismissCard(card.id)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  cardContainer: {
    position: 'absolute',
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    left: (SCREEN_WIDTH - CARD_WIDTH) / 2,
    top: (SCREEN_HEIGHT - CARD_HEIGHT) / 2,
  },
  card: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 20,
  },
  text: {
    color: 'white',
    fontSize: 28,
    fontWeight: 'bold',
  },
  smallText: {
    color: 'white',
    fontSize: 16,
    marginTop: 10,
    opacity: 0.9,
  },
});